import Image from "next/image";
import { StickySteps } from "@/components/client";

export default function Services() {
  return (
    <section id="services" className="section">
      <div className="container">
        <div className="row-layout mb-64 absj9q_root ">
          <h2 className="absj9q_title">How we can help you</h2>
          <p className="text-body-l">
            {
              "We've worked with enterprises, midmarket and fast-growing startups. We're extremely agile and don't like to sit around and just bill you."
            }
          </p>
        </div>
        <StickySteps
          labels={["AI Chief of Staff", "Design Retainer", "UX Innovation"]}
          hrefs={[
            "/service/ai-brain",
            "/service/design-retainer",
            "/service/ux-innovation",
          ]}
          glyphs={["brain", "pen", "rocket"]}
          steps={[
            <div key="/service/ai-brain">
              <h3>AI Chief of Staff</h3>
              <p className="text-body mb-24 text-color-secondary _2kjtXW_description">
                {
                  "Set up an AI Chief of Staff: shared rules, connected tools and a memory that turns your team's daily AI use into organisational intelligence. Built with you."
                }
              </p>
            </div>,
            <div key="/service/design-retainer">
              <h3>Design Retainer</h3>
              <p className="text-body mb-24 text-color-secondary _2kjtXW_description">
                Get an on-demand design department without hiring. Product,
                marketing and brand design on a flexible retainer, run by
                designers with 60+ products shipped.
              </p>
            </div>,
            <div key="/service/ux-innovation">
              <h3>UX Innovation</h3>
              <p className="text-body mb-24 text-color-secondary _2kjtXW_description">
                Run startup-speed UX research, design and strategy in flexible
                sprints. Three hours a week from you, full engagement from us, a
                prototype to test every sprint.
              </p>
            </div>,
          ]}
          visuals={[
            <Image
              key="/service/ai-brain"
              src={{
                src: "/_next/static/immutable/media/ai-chief-of-staff.2vsdvq1m7jzto.webp",
                width: 2160,
                height: 1350,
                blurWidth: 8,
                blurHeight: 5,
                blurDataURL:
                  "data:image/webp;base64,UklGRvgAAABXRUJQVlA4TOwAAAAvBwABEM1VICICHgjICQAAAIBrY4IgIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEABAARCVQ8AADyQARMAAACA898LRYADAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAICncAyEHAQAAADj/ewkAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQ80AwTAAAAADOf0cEFAQBAACBAwAAAAAQAQAAAAAAAIEAAAQAAAAAgQMCCCKEBAFAEt7bwq7OLQ/48dOq3vKNTAFkfc5il31X3JMBEdvliP5Kxz6gFVmftbF+nWMTeA==",
              }}
              alt="AI Chief of Staff illustration"
              sizes="(max-width: 767px) 100vw, 640px"
              className="width-100 height-100 object-fit-cover"
            />,
            <Image
              key="/service/design-retainer"
              src={{
                src: "/_next/static/immutable/media/design-retainer.06whi57qneccg.webp",
                width: 2160,
                height: 1350,
                blurWidth: 8,
                blurHeight: 5,
                blurDataURL:
                  "data:image/webp;base64,UklGRvgAAABXRUJQVlA4TOsAAAAvBwABEM1VICICHgi6CgQAAID3ZwRwQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIkCAyjUAAOCBgJwAAAAAnP+phQABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYKG880A2cgAAAADOPx0AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAf/NAMEwAAAAAzn93OAkAAEIUAAAAAAACAQAAAAAAEAAgAAACAAAAAIADAIigiAQCAAJUQ7g66AOeU/1uo5+brX4BpGS2rC/6lQBhbWvvnX63QgHZ8jn1kdoqC/ADAA==",
              }}
              alt="Design Retainer illustration"
              sizes="(max-width: 767px) 100vw, 640px"
              className="width-100 height-100 object-fit-cover"
            />,
            <Image
              key="/service/ux-innovation"
              src={{
                src: "/_next/static/immutable/media/ux-innovation.2ad5fm2-9hunr.webp",
                width: 2160,
                height: 1350,
                blurWidth: 8,
                blurHeight: 5,
                blurDataURL:
                  "data:image/webp;base64,UklGRvAAAABXRUJQVlA4TOQAAAAvBwABEM1VICICHgjaCQQAAIBXvwFIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAARACk3c0HAAAeyDAIAAAAwPnv4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFSdB7IJAAAAAHD+OwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACUB4JhAgAAAHD+OwQBP3EAIAgAAAAAAAAEAABAuAAAAAAAAAAAAEAAAUAEEAgkCFCNBPx8wH2VeYrVz5E74PivClWeYzXAX111lq93WYDfvrf6uY2MAxQ=",
              }}
              alt="UX Innovation illustration"
              sizes="(max-width: 767px) 100vw, 640px"
              className="width-100 height-100 object-fit-cover"
            />,
          ]}
        />
      </div>
    </section>
  );
}
