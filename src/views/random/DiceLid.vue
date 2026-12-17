<template>
  <svg viewBox="-150 -150 300 300" aria-hidden="true" class="lacquer">
    <defs>
      <radialGradient id="red-glaze" cx=".35" cy=".27" r=".75">
        <stop stop-color="#ff8753" />
        <stop offset=".23" stop-color="#e33230" />
        <stop offset=".6" stop-color="#af0b24" />
        <stop offset=".84" stop-color="#710921" />
        <stop offset=".94" stop-color="#4b061e" />
        <stop offset="1" stop-color="#9f2229" />
      </radialGradient>
      <linearGradient id="brass" x2=".6" y2="1">
        <stop stop-color="#fff8bf" />
        <stop offset=".26" stop-color="#ffca4a" />
        <stop offset=".46" stop-color="#ba551b" />
        <stop offset=".65" stop-color="#ffeca1" />
        <stop offset=".82" stop-color="#ea8d24" />
        <stop offset="1" stop-color="#8d4117" />
      </linearGradient>
      <radialGradient id="finial" cx=".34" cy=".2" r=".85">
        <stop stop-color="#fffeda" />
        <stop offset=".45" stop-color="#ffce55" />
        <stop offset=".8" stop-color="#cf6719" />
        <stop offset="1" stop-color="#ffda67" />
      </radialGradient>
      <path id="petal" d="M0 -52Q-34 -83 0 -116Q34 -83 0 -52ZM0 -63L-5 -80L0 -95L5 -80Z" />
    </defs>
    <circle r="149" fill="#4d1321" />
    <circle r="144" fill="url(#red-glaze)" stroke="url(#brass)" stroke-width="7" />
    <g fill="none" stroke="url(#brass)">
      <circle r="135" stroke-width="2" />
      <circle r="120" />
      <circle r="127" stroke-width="5" stroke-dasharray="1.5 5.15" />
      <circle r="49" stroke-width="3" />
    </g>
    <g stroke="#ffcd70" fill="#650420" fill-opacity=".24" stroke-width="1.1">
      <use v-for="j in 12" :key="j" href="#petal" :transform="'rotate(' + 30 * j + ')'" />
    </g>
    <g v-for="j in 12" :key="j" :transform="'rotate(' + (30 * j + 15) + ')'" fill="#ffdc78">
      <path d="M0 -108L4 -98L0 -88L-4 -98Z" />
      <circle cy="-80" r="2" />
    </g>
    <path d="M-101 -50A112 112 0 0 1 45 -104Q-45 -116 -101 -50" fill="#fff" opacity=".33" />
    <circle cy="7" r="44" fill="#470522" opacity=".65" />
    <circle r="42" fill="url(#brass)" />
    <circle r="37" fill="#8d2813" />
    <circle cy="-4" r="34" fill="url(#finial)" />
    <g fill="#852427" transform="translate(0 -4)">
      <ellipse
        v-for="(v, i) in [-58, -19, 19, 58]"
        :key="i"
        :transform="'rotate(' + v + ')'"
        cy="-17"
        rx="4.2"
        ry="6"
      />
      <path d="M-13 6Q0 -13 13 6C24 23 5 15 0 15S-24 23 -13 6" />
    </g>
  </svg>
</template>
