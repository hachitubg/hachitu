<template>
  <svg viewBox="0 0 500 500" aria-hidden="true">
    <defs>
      <linearGradient id="mist" x2="0" y2="1">
        <stop stop-color="#9bd1cb" />
        <stop offset=".48" stop-color="#ffeac0" />
        <stop offset=".55" stop-color="#91cbc5" />
        <stop offset="1" stop-color="#327d83" />
      </linearGradient>
      <path
        id="gull"
        d="M0 1Q7-1 11 6Q14 0 24 0"
        stroke="#20575c"
        fill="none"
        stroke-width="2"
        stroke-linecap="round"
      />
      <path
        id="swell"
        d="M0 0h52m6 0h10M22 6h34M86 9h20M6 19h18"
        stroke="#ebf7ce"
        opacity=".54"
        stroke-linecap="round"
        stroke-width="2"
      />
      <g id="rock">
        <path
          fill="#37757a"
          d="M0 0 5-6 19-9 24-32 34-39 42-85 54-108 61-104 64-129 82-141 97-133 107-101 110-60 122-57 136-21 154-14 163 0Z"
        />
        <path
          fill="#73a28a"
          d="M18-9 30-37 39-39 41-78 53-104 52-58 64-105 62-126 81-143 98-134 106-104 86-126 81-109 73-114 70-60 57-35 50-43 43-22Z"
        />
        <path
          fill="#214f5c"
          d="M-6 0 44-16 66-43 81-34 94-96 103-65 113-63 120-58 143-24 148-13 194 0Z"
        />
        <path fill="#4a9180" d="M49-8 71-44 79-27 85-67 98-97 95-48 83-27 78-12Z" />
      </g>
    </defs>
    <path fill="url(#mist)" d="M0 0h500v500H0z" />
    <circle cx="250" cy="206" r="74" fill="#fff4ce" />
    <path
      d="M0 90H65Q88 64 108 88L114 88Q137 88 140 94L188 98H0ZM334 67H385Q392 43 427 57Q454 35 476 53H500V72H323ZM279 176H442V185H315Z"
      fill="#fffbe6"
      opacity=".48"
    />
    <g opacity=".23">
      <use href="#rock" transform="translate(23 253) scale(1.1 .85)" />
      <use href="#rock" transform="translate(405 252) scale(-1.22 .65)" />
    </g>
    <g opacity=".4">
      <use href="#rock" transform="translate(80 262) scale(.71)" />
      <use href="#rock" transform="translate(464 259) scale(-1.13 .88)" />
    </g>
    <use href="#rock" transform="translate(-62 286) scale(1.47 1.42)" />
    <use href="#rock" transform="translate(559 292) scale(-1.38 1.14)" />
    <path
      d="M-5 287 183 285 93 298 84 322 25 329 13 380 0 392ZM500 294 317 294 392 300 408 343 474 323 479 350 500 363Z"
      opacity=".16"
      fill="#1b5267"
    />
    <g transform="translate(175 259)" fill="#fff5cd" opacity=".7">
      <path
        d="M0 0H144L94 5H21ZM40 10H140L82 16H54ZM22 22H101V26H22ZM31 34H120V37H31ZM2 49H136V51H2ZM38 74H108V78H38ZM23 85H91V87H23Z"
      />
    </g>
    <use href="#gull" x="175" y="147" />
    <use href="#gull" x="205" y="163" />
    <use href="#gull" x="171" y="171" />
    <use href="#swell" x="90" y="279" />
    <use href="#swell" x="320" y="327" />
    <use href="#swell" x="370" y="287" />
    <use href="#swell" x="145" y="367" />
    <use href="#swell" x="330" y="410" />
    <use href="#swell" x="40" y="406" />
    <use href="#swell" x="170" y="461" />
    <use href="#swell" x="-30" y="329" />
    <g class="junk">
      <path d="M167 326Q249 346 339 317L316 340 191 344Z" fill="#194653" />
      <path d="M176 329Q241 350 330 325" stroke="#fdd581" stroke-width="3" fill="none" />
      <path d="M194 330V318H241V335M218 318V310H249V329M263 332V321H312V325" fill="#854531" />
      <path
        fill="none"
        stroke="#633b31"
        stroke-width="4"
        d="M255 329V178M308 326V223M208 328V237"
      />
      <path
        fill="#c55d39"
        d="M255 187Q196 245 222 305L256 314ZM308 229Q268 250 277 306L308 313ZM208 244Q170 266 184 305L208 311Z"
      />
      <path
        fill="#ef955a"
        d="M254 187 255 313 283 299Q282 234 254 187M308 228V313L332 301Q328 256 308 228M206 247V305L216 304Z"
      />
      <path
        stroke="#793b2a"
        stroke-width="2"
        fill="none"
        opacity=".65"
        d="M230 216 267 221M218 238 274 244M214 264 279 271M216 285 281 294M282 260 323 266M277 283 329 290M182 275 207 279M181 292 207 297"
      />
      <path d="M253 178V189L230 183Z" fill="#be482f" />
      <path d="M180 344H337L258 351 322 356 212 371 242 355Z" fill="#19566d" opacity=".32" />
    </g>
    <path
      d="M0 479 37 460 77 490 119 480 169 500H0Z M500 435 455 478 398 483 361 500H500Z"
      fill="#235661"
    />
    <g stroke="#21565b" fill="none" opacity=".6">
      <rect x="10" y="10" width="480" height="480" rx="9" />
      <path d="M28 27H472M28 473H472" />
    </g>
    <text
      x="250"
      y="87"
      fill="#205657"
      style="
        font:
          bold 32px Georgia,
          serif;
        letter-spacing: 3px;
      "
      text-anchor="middle"
    >
      VỊNH HACHI
    </text>
    <path
      d="M197 106H240M260 106H303M244 106 250 103 256 106 250 109Z"
      stroke="#347172"
      fill="#347172"
    />
  </svg>
</template>
<style scoped>
svg {
  display: block;
  width: 100%;
  height: 100%;
}
.junk {
  transform-origin: 250px 330px;
  animation: sail 6s ease-in-out infinite alternate;
}
@keyframes sail {
  from {
    transform: translate(-4px, -1px) rotate(-1deg);
  }
  to {
    transform: translate(7px, 2px) rotate(1deg);
  }
}
</style>
