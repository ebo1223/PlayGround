/* Golf Challenge — Cypress Cove front nine.
 * World coordinates are 1280 x 800. One yard is 1.35 world pixels, so the
 * yardages shown in the HUD match the shots you can actually hit.
 */
(function () {
  'use strict';

  const PX_PER_YARD = 1.35;

  const HOLES = [
    {
      /* 1 */ name: 'First Light', par: 4, seed: 101,
      tee: { x: 250, y: 600 }, cup: { x: 800, y: 350 },
      green: { x: 800, y: 350, rx: 84, ry: 68, rot: -0.42 },
      fairway: [
        { x: 272, y: 588, w: 104 }, { x: 400, y: 568, w: 116 }, { x: 540, y: 520, w: 112 },
        { x: 660, y: 455, w: 104 }, { x: 752, y: 388, w: 96 }
      ],
      sand: [
        { x: 872, y: 436, rx: 58, ry: 31, rot: 0.45 },
        { x: 738, y: 280, rx: 46, ry: 27, rot: 0.25 }
      ],
      water: [],
      trees: [
        { x: 180, y: 450, r: 32 }, { x: 300, y: 420, r: 30 }, { x: 388, y: 372, r: 33 },
        { x: 470, y: 352, r: 28 }, { x: 566, y: 392, r: 31 }, { x: 642, y: 330, r: 29 },
        { x: 696, y: 238, r: 33 }, { x: 560, y: 640, r: 30 }, { x: 692, y: 600, r: 32 },
        { x: 905, y: 600, r: 33 }, { x: 990, y: 478, r: 32 }, { x: 982, y: 240, r: 30 },
        { x: 900, y: 168, r: 34 }, { x: 1030, y: 640, r: 30 }, { x: 875, y: 540, r: 25 }
      ],
      wind: { deg: -25, mph: 4 }, stripeAngle: -0.5
    },
    {
      /* 2 */ name: 'Sandy Bend', par: 3, seed: 202,
      tee: { x: 350, y: 560 }, cup: { x: 565, y: 430 },
      green: { x: 566, y: 426, rx: 80, ry: 65, rot: -0.5 },
      fairway: [
        { x: 372, y: 547, w: 54 }, { x: 446, y: 502, w: 70 }, { x: 516, y: 462, w: 82 }
      ],
      sand: [
        { x: 505, y: 504, rx: 51, ry: 26, rot: -0.6 },
        { x: 630, y: 478, rx: 42, ry: 24, rot: -0.4 }
      ],
      water: [
        { x: 248, y: 382, rx: 74, ry: 46, rot: 0.3 },
        { x: 770, y: 320, rx: 82, ry: 48, rot: -0.2 }
      ],
      trees: [
        { x: 250, y: 478, r: 31 }, { x: 305, y: 292, r: 34 }, { x: 418, y: 372, r: 30 },
        { x: 470, y: 328, r: 26 }, { x: 668, y: 326, r: 32 }, { x: 736, y: 548, r: 34 },
        { x: 640, y: 612, r: 30 }, { x: 468, y: 642, r: 32 }, { x: 840, y: 462, r: 32 },
        { x: 700, y: 236, r: 30 }, { x: 186, y: 570, r: 30 }, { x: 865, y: 230, r: 34 }
      ],
      wind: { deg: 196, mph: 7 }, stripeAngle: -0.25
    },
    {
      /* 3 */ name: "Serpent's Back", par: 5, seed: 303,
      tee: { x: 190, y: 610 }, cup: { x: 830, y: 215 },
      green: { x: 831, y: 216, rx: 82, ry: 65, rot: -0.25 },
      fairway: [
        { x: 228, y: 602, w: 104 }, { x: 360, y: 570, w: 116 }, { x: 500, y: 515, w: 112 },
        { x: 610, y: 440, w: 104 }, { x: 680, y: 350, w: 98 }, { x: 745, y: 280, w: 90 },
        { x: 794, y: 236, w: 80 }
      ],
      sand: [
        { x: 774, y: 296, rx: 52, ry: 27, rot: 0.55 },
        { x: 898, y: 266, rx: 40, ry: 26, rot: -0.3 }
      ],
      water: [
        { x: 590, y: 566, rx: 94, ry: 52, rot: 0.15 },
        { x: 764, y: 424, rx: 68, ry: 43, rot: -0.7 }
      ],
      trees: [
        { x: 256, y: 458, r: 32 }, { x: 350, y: 378, r: 34 }, { x: 478, y: 360, r: 30 },
        { x: 600, y: 300, r: 32 }, { x: 664, y: 534, r: 31 }, { x: 500, y: 664, r: 30 },
        { x: 832, y: 596, r: 34 }, { x: 936, y: 492, r: 32 }, { x: 968, y: 334, r: 30 },
        { x: 916, y: 146, r: 32 }, { x: 424, y: 682, r: 28 }, { x: 690, y: 200, r: 28 },
        { x: 872, y: 430, r: 27 }, { x: 108, y: 500, r: 32 }
      ],
      wind: { deg: 170, mph: 6 }, stripeAngle: -0.6
    },
    {
      /* 4 */ name: 'The Gauntlet', par: 4, seed: 404,
      tee: { x: 220, y: 330 }, cup: { x: 795, y: 430 },
      green: { x: 796, y: 430, rx: 82, ry: 65, rot: 0.15 },
      fairway: [
        { x: 252, y: 338, w: 100 }, { x: 390, y: 355, w: 112 }, { x: 520, y: 385, w: 108 },
        { x: 630, y: 415, w: 100 }, { x: 714, y: 430, w: 92 }, { x: 754, y: 432, w: 80 }
      ],
      sand: [
        { x: 864, y: 378, rx: 48, ry: 28, rot: -0.3 },
        { x: 754, y: 504, rx: 44, ry: 24, rot: 0.25 }
      ],
      water: [
        { x: 428, y: 524, rx: 76, ry: 48, rot: 0.1 },
        { x: 560, y: 544, rx: 64, ry: 46, rot: -0.2 },
        { x: 682, y: 540, rx: 92, ry: 56, rot: -0.12 }
      ],
      trees: [
        { x: 250, y: 478, r: 30 }, { x: 340, y: 262, r: 32 }, { x: 470, y: 272, r: 30 },
        { x: 600, y: 292, r: 34 }, { x: 702, y: 328, r: 28 }, { x: 566, y: 242, r: 28 },
        { x: 886, y: 526, r: 32 }, { x: 934, y: 404, r: 34 }, { x: 986, y: 292, r: 30 },
        { x: 346, y: 604, r: 30 }, { x: 528, y: 654, r: 30 }, { x: 820, y: 656, r: 32 },
        { x: 280, y: 226, r: 30 }, { x: 156, y: 452, r: 30 }, { x: 922, y: 610, r: 28 }
      ],
      wind: { deg: 185, mph: 5 }, stripeAngle: 0.1
    },
    {
      /* 5 */ name: 'Island Green', par: 3, seed: 505,
      tee: { x: 230, y: 570 }, cup: { x: 492, y: 458 },
      green: { x: 492, y: 458, rx: 86, ry: 67, rot: -0.4 },
      fairway: [
        { x: 256, y: 560, w: 46 }, { x: 302, y: 536, w: 58 }
      ],
      sand: [
        { x: 450, y: 404, rx: 30, ry: 19, rot: 0.2 }
      ],
      water: [
        { x: 496, y: 462, rx: 174, ry: 134, rot: -0.25 }
      ],
      trees: [
        { x: 148, y: 388, r: 34 }, { x: 198, y: 292, r: 30 }, { x: 262, y: 334, r: 28 },
        { x: 752, y: 350, r: 34 }, { x: 824, y: 472, r: 32 }, { x: 722, y: 602, r: 32 },
        { x: 300, y: 682, r: 30 }, { x: 522, y: 694, r: 34 }, { x: 934, y: 584, r: 32 },
        { x: 140, y: 692, r: 32 }, { x: 874, y: 250, r: 30 }, { x: 320, y: 218, r: 30 },
        { x: 700, y: 200, r: 30 }, { x: 1004, y: 360, r: 30 }
      ],
      wind: { deg: 20, mph: 8 }, stripeAngle: 0.45
    },
    {
      /* 6 */ name: 'Cypress Alley', par: 4, seed: 606,
      tee: { x: 250, y: 450 }, cup: { x: 770, y: 420 },
      green: { x: 771, y: 420, rx: 76, ry: 60, rot: -0.08 },
      fairway: [
        { x: 274, y: 452, w: 90 }, { x: 400, y: 446, w: 98 }, { x: 520, y: 436, w: 92 },
        { x: 630, y: 425, w: 86 }, { x: 716, y: 422, w: 78 }
      ],
      sand: [
        { x: 722, y: 352, rx: 44, ry: 23, rot: -0.25 },
        { x: 830, y: 472, rx: 40, ry: 24, rot: 0.2 }
      ],
      water: [
        { x: 238, y: 642, rx: 82, ry: 50, rot: 0.2 },
        { x: 946, y: 620, rx: 70, ry: 44, rot: -0.3 }
      ],
      trees: [
        { x: 298, y: 378, r: 28 }, { x: 374, y: 344, r: 32 }, { x: 454, y: 336, r: 30 },
        { x: 534, y: 332, r: 32 }, { x: 614, y: 336, r: 28 }, { x: 286, y: 540, r: 28 },
        { x: 330, y: 566, r: 30 }, { x: 404, y: 588, r: 32 }, { x: 484, y: 592, r: 30 },
        { x: 564, y: 588, r: 34 }, { x: 642, y: 578, r: 30 }, { x: 720, y: 560, r: 28 },
        { x: 190, y: 318, r: 30 }, { x: 866, y: 360, r: 32 }, { x: 902, y: 520, r: 30 },
        { x: 800, y: 560, r: 26 }, { x: 644, y: 244, r: 30 }, { x: 820, y: 300, r: 28 }
      ],
      wind: { deg: -12, mph: 6 }, stripeAngle: -0.04
    },
    {
      /* 7 */ name: "Devil's Elbow", par: 4, seed: 707,
      tee: { x: 220, y: 240 }, cup: { x: 780, y: 505 },
      green: { x: 781, y: 505, rx: 80, ry: 63, rot: 0.32 },
      fairway: [
        { x: 248, y: 246, w: 100 }, { x: 390, y: 252, w: 108 }, { x: 500, y: 285, w: 102 },
        { x: 585, y: 350, w: 98 }, { x: 642, y: 425, w: 94 }, { x: 705, y: 480, w: 90 },
        { x: 752, y: 498, w: 80 }
      ],
      sand: [
        { x: 700, y: 576, rx: 52, ry: 27, rot: -0.2 },
        { x: 846, y: 444, rx: 44, ry: 26, rot: -0.5 }
      ],
      water: [
        { x: 454, y: 414, rx: 78, ry: 52, rot: -0.35 }
      ],
      trees: [
        { x: 262, y: 356, r: 30 }, { x: 318, y: 148, r: 32 }, { x: 440, y: 162, r: 30 },
        { x: 560, y: 208, r: 32 }, { x: 642, y: 280, r: 30 }, { x: 758, y: 308, r: 32 },
        { x: 524, y: 534, r: 32 }, { x: 610, y: 594, r: 30 }, { x: 334, y: 486, r: 32 },
        { x: 220, y: 642, r: 30 }, { x: 452, y: 634, r: 32 }, { x: 884, y: 612, r: 32 },
        { x: 944, y: 368, r: 32 }, { x: 882, y: 266, r: 30 }, { x: 330, y: 612, r: 30 },
        { x: 800, y: 610, r: 26 }
      ],
      wind: { deg: 200, mph: 4 }, stripeAngle: 0.25
    },
    {
      /* 8 */ name: 'Lighthouse Bluff', par: 3, seed: 808,
      tee: { x: 370, y: 220 }, cup: { x: 590, y: 365 },
      green: { x: 591, y: 366, rx: 82, ry: 63, rot: 0.55 },
      fairway: [
        { x: 400, y: 250, w: 62 }, { x: 452, y: 278, w: 76 }, { x: 512, y: 318, w: 84 },
        { x: 556, y: 348, w: 78 }
      ],
      sand: [
        { x: 478, y: 386, rx: 56, ry: 28, rot: 0.5 },
        { x: 674, y: 354, rx: 42, ry: 24, rot: -0.45 }
      ],
      water: [
        { x: 872, y: 580, rx: 246, ry: 162, rot: -0.25 },
        { x: 1150, y: 690, rx: 190, ry: 150, rot: 0 },
        { x: 262, y: 670, rx: 138, ry: 78, rot: 0.1 }
      ],
      trees: [
        { x: 288, y: 314, r: 32 }, { x: 356, y: 386, r: 30 }, { x: 428, y: 444, r: 30 },
        { x: 560, y: 466, r: 28 }, { x: 644, y: 246, r: 34 }, { x: 744, y: 262, r: 32 },
        { x: 824, y: 302, r: 30 }, { x: 752, y: 168, r: 30 }, { x: 486, y: 166, r: 32 },
        { x: 312, y: 500, r: 32 }, { x: 912, y: 252, r: 34 }, { x: 1024, y: 330, r: 30 },
        { x: 1072, y: 442, r: 32 }, { x: 186, y: 400, r: 30 }, { x: 960, y: 380, r: 26 }
      ],
      wind: { deg: 215, mph: 8 }, stripeAngle: 0.55
    },
    {
      /* 9 */ name: 'Homeward Bound', par: 5, seed: 909,
      tee: { x: 200, y: 520 }, cup: { x: 840, y: 300 },
      green: { x: 841, y: 301, rx: 84, ry: 67, rot: -0.3 },
      fairway: [
        { x: 234, y: 528, w: 104 }, { x: 370, y: 522, w: 114 }, { x: 500, y: 480, w: 108 },
        { x: 600, y: 420, w: 100 }, { x: 690, y: 365, w: 94 }, { x: 770, y: 322, w: 88 },
        { x: 806, y: 306, w: 78 }
      ],
      sand: [
        { x: 756, y: 264, rx: 52, ry: 27, rot: 0.35 },
        { x: 906, y: 318, rx: 42, ry: 25, rot: -0.2 }
      ],
      water: [
        { x: 856, y: 456, rx: 92, ry: 54, rot: -0.25 },
        { x: 618, y: 594, rx: 88, ry: 48, rot: 0.15 }
      ],
      trees: [
        { x: 250, y: 398, r: 32 }, { x: 342, y: 330, r: 34 }, { x: 452, y: 258, r: 30 },
        { x: 560, y: 300, r: 32 }, { x: 640, y: 238, r: 30 }, { x: 760, y: 176, r: 32 },
        { x: 884, y: 186, r: 30 }, { x: 404, y: 648, r: 32 }, { x: 524, y: 686, r: 34 },
        { x: 742, y: 620, r: 32 }, { x: 944, y: 524, r: 32 }, { x: 982, y: 390, r: 32 },
        { x: 1012, y: 268, r: 30 }, { x: 300, y: 684, r: 30 }, { x: 160, y: 622, r: 30 },
        { x: 150, y: 388, r: 32 }, { x: 500, y: 328, r: 26 }
      ],
      wind: { deg: -14, mph: 8 }, stripeAngle: -0.35
    }
  ];

  /* The pin sits on the green, a touch away from its geometric centre so
   * every putting surface has a little character. */
  const PIN_OFFSETS = [
    { x: 0, y: 0 }, { x: -4, y: 3 }, { x: 8, y: -6 }, { x: -10, y: 4 }, { x: 3, y: -2 },
    { x: -8, y: 5 }, { x: 6, y: 4 }, { x: -5, y: -2 }, { x: 10, y: 2 }
  ];

  HOLES.forEach(function (h, i) {
    h.number = i + 1;
    h.id = i;
    h.green.cx = h.green.x;
    h.green.cy = h.green.y;
    h.cup = { x: h.green.x + PIN_OFFSETS[i].x, y: h.green.y + PIN_OFFSETS[i].y };
    const dx = h.cup.x - h.tee.x;
    const dy = h.cup.y - h.tee.y;
    h.pixelDistance = Math.sqrt(dx * dx + dy * dy);
    h.yards = Math.round(h.pixelDistance / PX_PER_YARD);
  });

  const TOTAL_PAR = HOLES.reduce(function (s, h) { return s + h.par; }, 0);
  const TOTAL_YARDS = HOLES.reduce(function (s, h) { return s + h.yards; }, 0);

  window.GOLF_COURSE = {
    PX_PER_YARD: PX_PER_YARD,
    HOLES: HOLES,
    TOTAL_PAR: TOTAL_PAR,
    TOTAL_YARDS: TOTAL_YARDS
  };
})();
