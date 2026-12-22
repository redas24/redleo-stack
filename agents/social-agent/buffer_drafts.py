"""Send the social agent's drafts to Buffer as DRAFTS for X, Instagram and LinkedIn.

Nothing is scheduled or published from here. Every post is created with schedulingType "draft",
so the person opens Buffer, checks the post, adds an image where needed, and publishes it there.
TikTok is not sent: its video is filmed and posted by hand.

Runs only when BUFFER_API_KEY is set. Without it, the agent only writes its JSON drafts."""
import json
import os
import pathlib
import urllib.request

API_URL = os.environ.get("BUFFER_API_URL", "https://api.buffer.com")

ACCOUNT_QUERY = "query { account { organizations { id name } } }"
CHANNELS_QUERY = (
    "query GetChannels($organizationId: OrganizationId!) { "
    "channels(organizationId: $organizationId) { id name service isDisconnected } }"
)
CREATE_MUTATION = (
    "mutation CreatePost($input: CreatePostInput!) { "
    "createPost(input: $input) { ... on Post { id status } ... on InvalidInputError { message } } }"
)

# Buffer service name -> the part of today's JSON that becomes that post.
SERVICES = ("twitter", "instagram", "linkedin")


def gql(query: str, variables: dict | None = None) -> dict:
    """One GraphQL call to Buffer. Raises if Buffer returns request-level errors."""
    body = json.dumps({"query": query, "variables": variables or {}}).encode()
    req = urllib.request.Request(
        API_URL,
        data=body,
        headers={
            "Authorization": f"Bearer {os.environ['BUFFER_API_KEY']}",
            "Content-Type": "application/json",
            "User-Agent": "redleo-social-agent",
        },
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        payload = json.loads(resp.read().decode())
    if payload.get("errors"):
        raise RuntimeError("Buffer error: " + "; ".join(e.get("message", "?") for e in payload["errors"]))
    return payload["data"]


def post_for(service: str, draft: dict) -> tuple[str, dict | None]:
    """The text and platform settings for one service's draft."""
    if service == "twitter":
        reply = draft["x_post"].get("reply_with_link")
        meta = {"twitter": {"thread": [{"text": reply}]}} if reply else None
        return draft["x_post"]["text"], meta
    if service == "instagram":
        # Instagram needs an image. The image prompt is not sent: add the picture in Buffer.
        return draft["instagram"]["caption"], {"instagram": {"type": "post"}}
    return draft["linkedin"]["post"], None


def find_channels(call) -> dict[str, str]:
    """Map each service we post to onto its connected Buffer channel id."""
    data = call(ACCOUNT_QUERY)
    found: dict[str, str] = {}
    for org in data["account"]["organizations"]:
        chans = call(CHANNELS_QUERY, {"organizationId": org["id"]})["channels"]
        for ch in chans:
            svc = ch["service"]
            if svc in SERVICES and not ch.get("isDisconnected") and svc not in found:
                found[svc] = ch["id"]
    return found


def send_drafts(draft: dict, day: str, out_dir: pathlib.Path, call=gql) -> dict:
    """Create one Buffer draft per connected service. Returns what happened for each.
    A record file stops the same day's run from creating the drafts twice."""
    record = out_dir / f"{day}.buffer.json"
    if record.exists():
        print(f"Buffer drafts for {day} already created; skipping ({record})")
        return json.loads(record.read_text())

    channels = find_channels(call)
    results: dict[str, dict] = {}
    for service in SERVICES:
        if service not in channels:
            results[service] = {"status": "skipped", "reason": "no connected channel found"}
            continue
        text, meta = post_for(service, draft)
        variables = {
            "input": {
                "channelId": channels[service],
                "text": text,
                "schedulingType": "draft",  # never "scheduled" or "now" from this agent
                "mode": "queue",
                **({"metadata": meta} if meta else {}),
            }
        }
        try:
            data = call(CREATE_MUTATION, variables)["createPost"]
            if "message" in data:  # InvalidInputError branch
                results[service] = {"status": "rejected", "reason": data["message"]}
            else:
                results[service] = {"status": "draft", "id": data["id"]}
        except Exception as e:  # one platform failing must not stop the others
            results[service] = {"status": "error", "reason": str(e)}

    out_dir.mkdir(parents=True, exist_ok=True)
    record.write_text(json.dumps(results, indent=2) + "\n")
    return results
