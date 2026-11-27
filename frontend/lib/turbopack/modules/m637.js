// Original Turbopack module 637
export default e=>{"use strict";let t={maxPixelRatio:1.5,idleAfterMs:300,startTimeoutMs:1500,startDelayMs:200};e.s(["I",0,t,"v",0,function(e){if("function"==typeof requestIdleCallback){let r=requestIdleCallback(e,{timeout:t.startTimeoutMs});return()=>cancelIdleCallback(r)}let r=window.setTimeout(e,t.startDelayMs);return()=>clearTimeout(r)}])};
