<template>
  <section class="profile" lang="en">
    <h2><img src="../../assets/archive/github.svg" alt="">About Me</h2>
    <RouterLink class="profile-photo" to="/about">
      <img src="../../assets/archive/portrait.png" alt="窗边的插画" width="1200" height="1706">
      <span>Read More <img src="../../assets/archive/read-more.svg" alt=""></span>
    </RouterLink>
    <div class="bio">
      <div class="bio-text">
        <h3>HELLO, I am</h3>
        <p>
          <strong>welcome to my little corner.</strong><br>
          I love capturing little moments, exploring the world around me, and finding joy in the simplest things.<br>
          This is a little space for everything I love.
        </p>
      </div>
      <div class="interests">
        <RouterLink to="/avalon/notes">Interests &amp; Hobbies</RouterLink>
        <RouterLink to="/about">Personal Philosophy</RouterLink>
        <RouterLink to="/projects">Selected Works</RouterLink>
        <span>AI Infra</span>
        <RouterLink class="detail" to="/about" aria-label="关于我">
          <img src="../../../design/first-screen/assets/imgArrowUpRight1.svg" alt="">
        </RouterLink>
      </div>
    </div>
  </section>
</template>

<style scoped>
.profile {
  display:grid;
  grid-template-columns:16.7rem 1fr;
  grid-template-rows:3rem 1fr;
  gap:1rem 3.1rem;
  position:relative;
  min-height:36.8rem;
  padding:1.2rem 3.4rem 2.9rem 2.6rem;
}
.profile::before {
  content:"";
  position:absolute;
  inset:0 -.4rem -.8rem;
  background:url('../../assets/archive/profile-panel.svg') center / 100% 100% no-repeat;
  z-index:-1;
}
html.dark .profile { background:var(--panel); border-radius:4rem }
html.dark .profile::before { display:none }
.profile h2 { grid-column:1/-1; font:2rem Inter,sans-serif; text-transform:none; letter-spacing:0; gap:1.3rem; padding-left:.6rem }
.profile h2 img { width:2.6rem }
.profile-photo { display:grid; gap:1.4rem; align-self:start }
.profile-photo > img { width:100%; height:auto; border-radius:1.4rem; opacity:.8; box-shadow:var(--paper-shadow) }
.profile-photo span,.interests > * {
  display:flex;
  justify-content:center;
  align-items:center;
  border-radius:3rem;
  background:var(--button);
  color:white;
}
.profile-photo span { gap:1.2rem; font:2rem Inder,sans-serif; height:3.6rem; box-shadow:var(--paper-shadow) }
.profile-photo span img,.detail img { width:2rem }
.bio { position:relative; padding-left:5rem }
.bio::before { position:absolute; content:""; left:0; top:1.4rem; bottom:1.1rem; width:1px; background:var(--line) }
.bio h3 { font:2.4rem/3rem BodoniSC,serif; text-shadow:var(--paper-shadow) }
.bio p { margin-top:2rem; font:max(12px,1.5rem)/1.21 Inter,sans-serif }
.interests { display:flex; align-items:center; gap:.8rem .6rem; flex-wrap:wrap; border-top:1px solid var(--line); padding-top:1.8rem; margin-top:2.15rem }
.interests > * { font:max(9px,1rem) Inder,sans-serif; padding:0 1rem; height:2.8rem }
.interests > :is(:first-child,span) { background:#607e95; box-shadow:var(--paper-shadow) }
.interests .detail { margin-left:auto; width:3.8rem; height:3.8rem; box-shadow:0 .2rem .5rem #0003 }
.interests a:hover,.profile-photo:hover span { background:var(--button-hover) }
@media (991px <= width <= 1260px), (min-width:991px) and (max-height:895px) {
  .bio { padding-left:3.6rem }
  .interests > * { padding-inline:.65rem }
  .interests { margin-top:1rem; padding-top:1rem }
  .bio p { margin-top:1rem }
}
@media (max-width:680px) {
  .profile { grid-template-columns:32% 1fr; padding:20px; gap:18px; min-height:0; background:var(--panel); box-shadow:var(--paper-shadow); border-radius:22px }
  .profile::before,.bio::before { display:none }
  .profile-photo span { font-size:clamp(12px,3.5vw,14px); gap:1px; white-space:nowrap }
  .profile-photo span img { width:13px }
  .bio { display:contents }
  .bio h3 { font-size:21px }
  .bio p { margin-top:8px; font-size:13px; line-height:1.45 }
  .interests { grid-column:1/-1; margin:0; gap:7px }
  .interests > * { min-height:32px; font-size:11px }
}
</style>
