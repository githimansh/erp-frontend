import {createElement} from "react";
import {ShoppingCart} from "lucide-react";

export default function POSHeader({icon:Icon=ShoppingCart,title="POS Billing",subtitle="Sales, payments and linked returns"}){
  return <header className="pos-intro">
    <span>{createElement(Icon,{size:30,strokeWidth:2.3})}</span>
    <div><h1>{title}</h1><p>{subtitle}</p></div>
    <svg className="pos-counter" viewBox="0 0 310 80" aria-hidden="true">
      <defs>
        <linearGradient id="terminal" x2=".7" y2="1"><stop stopColor="#5685f3"/><stop offset="1" stopColor="#123579"/></linearGradient>
        <linearGradient id="paperbag" x2="1" y2="1"><stop stopColor="#ffe7a4"/><stop offset="1" stopColor="#ffb543"/></linearGradient>
        <linearGradient id="register" x2="0" y2="1"><stop stopColor="#76aaff"/><stop offset="1" stopColor="#2545ad"/></linearGradient>
        <linearGradient id="leaf" x2="1" y2="1"><stop stopColor="#77e69e"/><stop offset="1" stopColor="#03936c"/></linearGradient>
      </defs>
      <path fill="#bbd6f9" d="M1 77h308v2H1z"/>
      <path fill="url(#leaf)" d="M39 74Q5 40 22 41Q44 43 42 72Q35 36 54 29Q77 21 45 75Z"/>
      <path d="M26 48L42 72L55 37" fill="none" stroke="#159567" strokeWidth="2"/>
      <path fill="#72b4dd" d="M11 77Q9 64 26 65Q38 65 38 77"/>
      <path fill="url(#register)" d="M46 72L55 52Q56 49 60 49H93L103 61V77H45Z"/>
      <path fill="#173c8b" d="M90 50L103 61V77H85Z"/>
      <path fill="white" d="M55 56L63 38H90L83 56Z"/>
      <path d="M66 42H86M64 46H80M63 50H84M57 61H80M56 65H76" stroke="#bed8ff" strokeWidth="2"/>
      <path fill="#233c79" d="M139 52H167L177 74H148Z"/>
      <path fill="url(#terminal)" d="M127 69H191Q198 69 198 77H121Q121 69 127 69"/>
      <g transform="translate(121 4) skewX(-12)">
        <rect width="80" height="55" rx="6" fill="url(#terminal)"/>
        <rect x="5" y="5" width="69" height="44" rx="3" fill="#f4faff"/>
        {[0,1,2,3,4,5].map(i=><rect key={i} x={9+(i%3)*21} y={11+Math.floor(i/3)*17} width="18" height="14" rx="1" fill={i===5?"#6396fa":"#bcdaff"}/>)}
      </g>
      <path fill="#398df0" d="M258 77L264 54H292L298 77Z"/>
      <path fill="#16b99d" d="M274 77L278 57H299L304 77Z"/>
      <path d="M268 57Q268 36 277 46Q282 50 281 58M276 57Q276 36 285 46Q290 50 289 58" stroke="#214990" strokeWidth="1.5" fill="none"/>
      <path fill="url(#paperbag)" d="M211 77L216 34H257L264 77Z"/>
      <path fill="#eb9636" d="M257 34H266L275 77H264Z"/>
      <path d="M227 38C225 8 247 8 247 39M234 38C232 8 254 8 254 39" stroke="#132f75" strokeWidth="2" fill="none"/>
    </svg>
  </header>;
}
