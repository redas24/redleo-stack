// Clock for the site header. Shows the visitor's local time three ways:
// digital (HH:MM:SS), binary (one column per digit, top dot = 8, then 4, 2, 1)
// and analogue (hour, minute and second hands). Plain JavaScript, no libraries.
(function () {
  'use strict';

  var clock = document.querySelector('[data-clock]');
  if (!clock) return;

  var digital = clock.querySelector('[data-clock-digital]');
  var columns = clock.querySelectorAll('.bin-col');
  var hands = {
    hour: clock.querySelector('.hour'),
    min: clock.querySelector('.min'),
    sec: clock.querySelector('.sec')
  };

  // Each binary column gets four dots, from the 8 bit at the top to the 1 bit at the bottom.
  columns.forEach(function (col) {
    for (var i = 0; i < 4; i++) col.appendChild(document.createElement('span'));
  });

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function turn(hand, degrees) {
    if (hand) hand.setAttribute('transform', 'rotate(' + degrees + ' 22 22)');
  }

  function update() {
    var now = new Date();
    var h = now.getHours();
    var m = now.getMinutes();
    var s = now.getSeconds();

    digital.textContent = pad(h) + ':' + pad(m) + ':' + pad(s);

    // Six digits: hour tens, hour units, minute tens, minute units, second tens, second units.
    var digits = [Math.floor(h / 10), h % 10, Math.floor(m / 10), m % 10, Math.floor(s / 10), s % 10];
    columns.forEach(function (col, c) {
      var dots = col.children;
      for (var b = 0; b < 4; b++) {
        dots[b].className = ((digits[c] >> (3 - b)) & 1) ? 'on' : '';
      }
    });

    turn(hands.sec, s * 6);
    turn(hands.min, (m + s / 60) * 6);
    turn(hands.hour, ((h % 12) + m / 60) * 30);
  }

  update();
  setInterval(update, 1000);
})();
