"""Send the social agent's drafts to Buffer as DRAFTS for Instagram and LinkedIn (X is off: the X campaign owns it).

Nothing is scheduled or published from here. Every post is created with saveToDraft true,
so the person opens Buffer, checks the post, adds an image where needed, and publishes it there.
TikTok is not sent: its video is filmed and posted by hand.

Requests follow Buffer's documented shapes (developers.buffer.com):
- account { organizations { id name } }
- channels(input: { organizationId }) { id name service }
- createPost(input: {...}) with PostActionSuccess / MutationError results.

Runs only when BUFFER_API_KEY is set. Without it, the agent only writes its JSON drafts."""
import json
import os
import pathlib
import urllib.request

API_URL = os.environ.get("BUFFER_API_URL", "https://api.buffer.com")

ACCOUNT_QUERY = "query { account { organizations { id name } } }"

# Buffer service name -> the part of today's JSON that becomes that post.
# X is not sent from here since 2026-12-25: the X campaign in Buffer owns the X account.
SERVICES = ("instagram", "linkedin")


class GqlEnum(str):
    """A GraphQL enum value, sent unquoted (for example mode: addToQueue)."""


def gql_literal(value) -> str:
    """Write a value as a GraphQL input literal. JSON strings are valid GraphQL strings,
    but object keys must be unquoted, so the keys are written by hand."""
    if isinstance(value, GqlEnum):
        return str(value)
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, str):
        return json.dumps(value)
    if isinstance(value, dict):
        return "{" + ", ".join(f"{k}: {gql_literal(v)}" for k, v in value.items()) + "}"
    if isinstance(value, list):
        return "[" + ", ".join(gql_literal(v) for v in value) + "]"
    return str(value)


def channels_query(organization_id: str) -> str:
    """Connected channels of one organisation. The argument is a single input object."""
    return (
        "query { channels(input: " + gql_literal({"organizationId": organization_id})
        + ") { id name service } }"
    )


def create_mutation(input_obj: dict) -> str:
    """The createPost mutation, as documented in Buffer's create-draft-post example."""
    return (
        "mutation { createPost(input: " + gql_literal(input_obj) + ") { "
        "... on PostActionSuccess { post { id text } } ... on MutationError { message } } }"
    )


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
    """The text and platform metadata of one service's draft.
    For X, the link reply goes in as the second item of a thread. Buffer's threaded-post example
    repeats the first item as the top-level text, so both are set to the main X post.
    Instagram carries its post type in metadata, as in Buffer's Instagram example."""
    if service == "twitter":
        main = draft["x_post"]["text"]
        reply = draft["x_post"].get("reply_with_link")
        if not reply:
            return main, None
        return main, {"twitter": {"thread": [{"text": main}, {"text": reply}]}}
    if service == "instagram":
        # Instagram may refuse a draft with no image. If so, the result says so and the others go on.
        meta = {"instagram": {"type": GqlEnum("post"), "shouldShareToFeed": True}}
        return draft["instagram"]["caption"], meta
    return draft["linkedin"]["post"], None


def find_channels(call) -> dict[str, str]:
    """Map each service we post to onto its connected Buffer channel id.
    One organisation failing to list its channels does not stop the others."""
    data = call(ACCOUNT_QUERY)
    found: dict[str, str] = {}
    for org in data["account"]["organizations"]:
        try:
            chans = call(channels_query(org["id"]))["channels"]
        except Exception as e:
            print(f"Buffer: could not list channels for organisation {org.get('id')}: {e}")
            continue
        for ch in chans:
            svc = ch.get("service")
            if svc in SERVICES and svc not in found:
                found[svc] = ch["id"]
    return found


def send_drafts(draft: dict, day: str, out_dir: pathlib.Path, call=gql) -> dict:
    """Create one Buffer draft per connected service and return what happened for each.

    The day's record file holds the result per service. A later run the same day creates only
    the services that are not already drafts, so a partial failure can be retried without
    duplicating the drafts that went through."""
    record = out_dir / f"{day}.buffer.json"
    results: dict[str, dict] = json.loads(record.read_text()) if record.exists() else {}

    channels = find_channels(call)
    print(f"Buffer: connected channels found for: {', '.join(sorted(channels)) or 'none'}")
    if not channels:
        # Nothing to post to. No record is written, so a later run can try again.
        return {"status": "no channels", "reason": "no connected X, Instagram or LinkedIn channel in Buffer"}

    for service in SERVICES:
        if results.get(service, {}).get("status") == "draft":
            continue  # already drafted on an earlier run today
        if service not in channels:
            results[service] = {"status": "skipped", "reason": "no connected channel found"}
            continue
        text, meta = post_for(service, draft)
        input_obj = {
            "text": text,
            "channelId": channels[service],
            "schedulingType": GqlEnum("automatic"),
            "mode": GqlEnum("addToQueue"),
            "saveToDraft": True,  # keeps the post a draft: it is not published until someone schedules it
        }
        if meta:
            input_obj["metadata"] = meta
        if input_obj["saveToDraft"] is not True:  # hard stop: this agent never sends anything live
            raise RuntimeError("saveToDraft must be true")
        try:
            data = call(create_mutation(input_obj))["createPost"]
            if "post" in data:  # PostActionSuccess branch
                results[service] = {"status": "draft", "id": data["post"]["id"]}
            else:  # MutationError branch
                results[service] = {"status": "rejected", "reason": data.get("message", "unknown")}
        except Exception as e:  # one platform failing must not stop the others
            results[service] = {"status": "error", "reason": str(e)}
        print(f"Buffer: {service} -> {results[service]['status']}"
              + (f" ({results[service].get('reason', '')})" if results[service]["status"] != "draft" else ""))

    out_dir.mkdir(parents=True, exist_ok=True)
    record.write_text(json.dumps(results, indent=2) + "\n")
    return results
