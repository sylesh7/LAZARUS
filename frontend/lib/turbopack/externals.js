// Framework modules the original client code imports, mapped by their Turbopack ids
// to this app's own React / Next.js instances (so hooks, router and context are shared).
import * as React from "react";
import * as JSXRuntime from "react/jsx-runtime";
import * as ReactDOM from "react-dom";
import * as Navigation from "next/navigation";
import Link, { useLinkStatus } from "next/link";
import NextImage from "next/image";
import dynamic from "next/dynamic";
import { register } from "./runtime";

register([71645], (e, m) => { m.exports = { ...React }; }); // react
register([43476], (e, m) => { m.exports = { ...JSXRuntime }; }); // react/jsx-runtime
register([74080], (e, m) => { m.exports = { ...ReactDOM }; }); // react-dom
register([18566], (e, m) => { m.exports = { ...Navigation }; }); // next/navigation
register([22016], (e, m) => { m.exports = { __esModule: true, default: Link, useLinkStatus }; }); // next/link
register([5500], (e, m) => { m.exports = { __esModule: true, Image: NextImage, default: NextImage }; }); // next/image
register([70703], (e, m) => { m.exports = { __esModule: true, default: dynamic }; }); // next/dynamic
