<template>
  <span class="sold-overlay"><span class="sold-seal"><strong>已售出</strong></span></span>
</template>

<style scoped>
.sold-overlay {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  pointer-events: none;
  background: rgb(13 18 26 / 42%);
}
.sold-seal {
  position: relative;
  display: grid;
  place-items: center;
  width: clamp(60px, 38%, 108px);
  aspect-ratio: 1;
  border: 3px double rgb(255 255 255 / 82%);
  border-radius: 50%;
  background: rgb(27 33 41 / 72%);
  transform: rotate(-13deg);
  color: #fff;
}
.sold-seal::before {
  content: '';
  position: absolute;
  inset: 5px;
  border: 1px dashed rgb(255 255 255 / 60%);
  border-radius: 50%;
}
.sold-seal strong {
  position: relative;
  width: 118%;
  padding: .12em 0;
  text-align: center;
  border: 2px solid #d7dce1;
  border-radius: 4px;
  background: #38414b;
  font-size: clamp(15px, 1.8vw, 22px);
  line-height: 1.3;
  letter-spacing: .12em;
  text-indent: .12em;
}
</style>
