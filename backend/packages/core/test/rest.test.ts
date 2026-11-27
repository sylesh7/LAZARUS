import { describe, expect, it } from "vitest";
import { hoistWrappedPosts, incrementalSearch } from "../src/rest.js";

const post = (data: string) => ({ "@type": "/qorechain.rdk.v1.MsgPostRollupData", poster: "qor1x", rollup_id: "r", data });

describe("hoistWrappedPosts", () => {
  it("lifts a post wrapped in authz MsgExec to the top level", () => {
    const tx = { tx: { body: { messages: [{ "@type": "/cosmos.authz.v1beta1.MsgExec", grantee: "qor1g", msgs: [post("AAAA")] }] } } };
    hoistWrappedPosts(tx);
    expect(tx.tx.body.messages.length).toBe(2);
    expect((tx.tx.body.messages[1] as any).data).toBe("AAAA");
  });
  it("handles nested wrappers and leaves direct posts alone", () => {
    const direct = post("BBBB");
    const tx = {
      tx: {
        body: {
          messages: [direct, { "@type": "/x.Wrapper", inner: { messages: [{ "@type": "/y.W2", msgs: [post("CCCC")] }] } }],
        },
      },
    };
    hoistWrappedPosts(tx);
    const datas = tx.tx.body.messages.map((m: any) => m.data).filter(Boolean);
    expect(datas).toEqual(["BBBB", "CCCC"]);
  });
});

describe("incrementalSearch", () => {
  it("queries in full once, then only from the last height, de-duplicating", async () => {
    const calls: string[] = [];
    const db = [
      { txhash: "A", height: "10" },
      { txhash: "B", height: "12" },
    ];
    const search = async (q: string) => {
      calls.push(q);
      const m = q.match(/tx\.height>=(\d+)/);
      const min = m ? Number(m[1]) : 0;
      return db.filter((t) => Number(t.height) >= min);
    };
    const s = incrementalSearch(search, 0);
    expect((await s("rdk_data_posted.rollup_id='r'")).map((t) => t.txhash)).toEqual(["A", "B"]);
    db.push({ txhash: "C", height: "15" });
    expect((await s("rdk_data_posted.rollup_id='r'")).map((t) => t.txhash)).toEqual(["A", "B", "C"]);
    expect(calls[0]).toBe("rdk_data_posted.rollup_id='r'");
    expect(calls[1]).toBe("rdk_data_posted.rollup_id='r' AND tx.height>=12");
  });
});
