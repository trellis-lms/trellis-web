/** Our own drawn scene in place of every YouTube resource: no real video, thumbnail or request. */
export const SCENE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b3a7a"/><stop offset=".55" stop-color="#e98d6b"/><stop offset="1" stop-color="#ffd79a"/></linearGradient></defs>
<rect width="640" height="360" fill="url(#s)"/><circle cx="470" cy="190" r="46" fill="#fff1c9"/>
<path d="M0 230 90 170 170 222 260 150 370 235 470 195 560 240 640 205V360H0Z" fill="#43366b"/>
<rect y="262" width="640" height="98" fill="#241f3f"/>
<g transform="translate(60 176)"><rect width="190" height="100" fill="#f4e3c8"/><path d="M-12 0H202L186-30H4Z" fill="#b8483f"/><rect x="18" y="26" width="66" height="44" rx="3" fill="#ffcf73"/><rect x="108" y="26" width="34" height="74" fill="#6b3f36"/><rect x="152" y="26" width="24" height="44" rx="3" fill="#ffcf73"/></g>
<g transform="translate(330 236)"><rect width="262" height="46" rx="14" fill="#dfe6f2"/><g fill="#33406e"><rect x="14" y="9" width="34" height="20" rx="3"/><rect x="58" y="9" width="34" height="20" rx="3"/><rect x="102" y="9" width="34" height="20" rx="3"/><rect x="146" y="9" width="34" height="20" rx="3"/><rect x="190" y="9" width="34" height="20" rx="3"/></g><rect y="34" width="262" height="5" fill="#d0574a"/></g>
<rect y="284" width="640" height="4" fill="#8e86b5"/><rect y="296" width="640" height="3" fill="#8e86b5"/></svg>`;

const API = `(()=>{window.YT={Player:function(el,o){let t=1,state=2,since=0,rate=1;
const now=()=>state===1?t+(performance.now()-since)/1000*rate:t;const set=s=>{t=now();since=performance.now();state=s;o.events.onStateChange({target:p,data:s})};
const p={playVideo(){if(state!==1)set(1)},pauseVideo(){if(state!==2)set(2)},seekTo(x){t=x;since=performance.now()},getCurrentTime:now,getDuration:()=>28,getPlayerState:()=>state,
setPlaybackRate(r){t=now();since=performance.now();rate=r},getPlaybackRate:()=>rate,destroy(){}};setTimeout(()=>o.events.onReady({target:p}),50);return p}};window.onYouTubeIframeAPIReady&&window.onYouTubeIframeAPIReady()})()`;

export async function drawnYouTube(context) {
  await context.route(
    /^https:\/\/([a-z-]+\.)?(youtube|youtube-nocookie|ytimg|googlevideo)\.com\//,
    (route) => {
      const url = route.request().url();
      if (url.includes("iframe_api")) return route.fulfill({ contentType: "text/javascript", body: API });
      if (url.includes("/embed/"))
        return route.fulfill({
          contentType: "text/html",
          body: `<!doctype html><body style="margin:0;height:100vh;overflow:hidden">${SCENE}</body>`,
        });
      if (url.includes("ytimg")) return route.fulfill({ contentType: "image/svg+xml", body: SCENE });
      return route.abort();
    },
  );
}
