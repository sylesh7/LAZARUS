// Original Turbopack module 92183
export default e=>{"use strict";var t=e.i(71645);e.s(["f",0,function(e,r="0px"){let[n,a]=(0,t.useState)(!1);return(0,t.useEffect)(()=>{let t=e.current;if(!t)return;let n=new IntersectionObserver(([e])=>{e.isIntersecting&&(a(!0),n.disconnect())},{rootMargin:r});return n.observe(t),()=>n.disconnect()},[e,r]),n}])};
