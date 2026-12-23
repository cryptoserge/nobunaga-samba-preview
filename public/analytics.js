if (location.origin === 'https://samba.azuchijo.jp') {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments) };
  gtag('js', new Date());
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-PFFCZ64H';
  document.head.append(tag);

  // 各音源の初回再生だけを記録し、シーク・再開・再バッファを重複して数えない。
  for (const audio of document.querySelectorAll('audio')) {
    const name = audio.getAttribute('src').split('/').pop().split('.')[0];
    audio.addEventListener('playing', () => gtag('event', 'audio_start', { content_id: name }), { once: true });
  }
  const story = new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio < 0.5) return;
    gtag('event', 'sashizu_view');
    story.disconnect();
  }, { threshold: 0.5 });
  story.observe(document.querySelector('#story h2'));

  document.querySelector('.drawing .enlarge').addEventListener('click', () => gtag('event', 'sashizu_zoom'));
  document.querySelector('.look-up .enlarge').addEventListener('click', () => gtag('event', 'atrium_zoom'));
  document.querySelector('.show-lyrics').addEventListener('click', () => {
    if (!document.querySelector('#lyrics').hidden) gtag('event', 'lyrics_open');
  });
  document.querySelector('.lesson-actions a').addEventListener('click', () => gtag('event', 'lesson_video_click'));
  for (const button of document.querySelectorAll('.event-play')) {
    const day = button.closest('.event').querySelector('time').dateTime;
    button.addEventListener('click', () => gtag('event', 'performance_video_click', { content_id: day }));
  }
  document.querySelector('.contact-button').addEventListener('click', () => gtag('event', 'contact_click'));
}
