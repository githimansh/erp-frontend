export default function StoreArt(){
  return <svg className="rf-shop" viewBox="0 0 290 84" aria-hidden="true">
    <defs>
      <linearGradient id="shopRoof" x2=".2" y2="1"><stop stopColor="#ff92ae"/><stop offset="1" stopColor="#af66bb"/></linearGradient>
      <linearGradient id="shopWall" x2="0" y2="1"><stop stopColor="#dfa3ca"/><stop offset="1" stopColor="#ffded1"/></linearGradient>
      <linearGradient id="shopGlass" x2="1" y2="1"><stop stopColor="#6289ed"/><stop offset="1" stopColor="#c0eeff"/></linearGradient>
      <linearGradient id="shopLeaf" x2="1" y2="1"><stop stopColor="#73e1ab"/><stop offset="1" stopColor="#21a388"/></linearGradient>
      <g id="shopTree"><ellipse cy="-25" rx="10" ry="22" fill="url(#shopLeaf)"/><path d="M0 0V-32M0-15l-6-7M0-10l6-8" stroke="#268d77" fill="none" strokeWidth="1.5"/></g>
    </defs>
    <ellipse cx="145" cy="78" rx="144" ry="5" fill="#a4bfea" opacity=".5"/>
    <path d="M2 77q0-17 12-10q2-25 19-6q14-14 20 16M223 76q2-20 20-10q9-22 20-5q13-13 15 4q12 0 10 12" fill="#7dd7ae"/>
    {[[16,.62],[39,1],[248,1.12],[271,.8]].map(([x,s])=><use key={x} href="#shopTree" transform={"translate("+x+" 77) scale("+s+")"}/>)}
    <path fill="#d8a186" d="M53 42l9-6h31v39H53z"/><rect x="53" y="42" width="29" height="33" fill="#ffcb9c"/>
    {[47,62].map(y=><g key={y}><rect x="57" y={y} width="8" height="9" fill="#fff1d0"/><rect x="70" y={y} width="8" height="9" fill="#b9d9fa"/></g>)}
    <use href="#shopTree" transform="translate(98 77) scale(.65)"/>
    <path fill="#db9bb8" d="M119 24h116v52H119z"/><rect x="119" y="23" width="72" height="53" fill="url(#shopWall)"/>
    <path d="M106 26l14-18h104l14 19v6H106z" fill="url(#shopRoof)"/>
    <path d="M106 26l14-18h86l-12 18z" fill="#ffadbd"/>
    {Array.from({length:8},(_,i)=><path key={i} transform={"translate("+(106+i*11)+" 0)"} d="M0 26l11-13h11L11 26v4a5.5 5.5 0 0 1-11 0z" fill={i%2?"#fff4f4":"#fb738c"}/>)}
    <g fill="url(#shopGlass)" stroke="#7976bc" strokeWidth="2"><rect x="125" y="42" width="27" height="33"/><rect x="158" y="42" width="27" height="26"/><rect x="201" y="42" width="23" height="20"/></g>
    <path d="M138 42v33m33-33v26m41-26v20" stroke="#fff" strokeWidth="2"/>
    <path d="M119 76h72" stroke="#8587c4" strokeWidth="4"/>
    <rect x="216" y="65" width="12" height="12" rx="2" fill="#df9566"/><path d="M222 66v5" stroke="#ffe2ab" strokeWidth="3"/>
  </svg>
}
