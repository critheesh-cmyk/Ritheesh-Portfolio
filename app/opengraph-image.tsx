import { ImageResponse } from "next/og";

export const alt = "RITHEESH — Portfolio 2026";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background:
            "linear-gradient(155deg, #B9BDCA 0%, #8D93A5 48%, #4E5466 100%)",
          color: "#FFFFFF",
          padding: "64px 72px",
          border: "4px solid #CFE4FF",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px",
              backgroundColor: "rgba(24, 29, 40, 0.72)",
              border: "1px solid rgba(207, 228, 255, 0.45)",
              borderRadius: "8px",
              padding: "10px 22px",
              fontSize: "20px",
              letterSpacing: "0.14em",
              textTransform: "uppercase",
            }}
          >
            <span
              style={{
                width: "10px",
                height: "10px",
                borderRadius: "9999px",
                backgroundColor: "#FFF21A",
              }}
            />
            <span>{"// © 2026 RITHEESH"}</span>
          </div>

          <div
            style={{
              width: "64px",
              height: "64px",
              borderRadius: "10px",
              backgroundColor: "rgba(24, 29, 40, 0.78)",
              border: "2px solid #CFE4FF",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "30px",
              fontWeight: 800,
              color: "#FFF21A",
            }}
          >
            R
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "18px",
            backgroundColor: "rgba(24, 29, 40, 0.65)",
            border: "1px solid rgba(228, 232, 241, 0.25)",
            borderRadius: "12px",
            padding: "36px 40px",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: "74px",
              fontWeight: 800,
              lineHeight: 0.98,
              letterSpacing: "-0.03em",
              textTransform: "uppercase",
            }}
          >
            <span>IDEAS INTO</span>
            <span>DIGITAL REALITY.</span>
          </div>
          <div style={{ fontSize: "26px", color: "#E4E8F1" }}>
            Computer Science Student. Developer. Technology Enthusiast.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "20px",
            color: "#E4E8F1",
          }}
        >
          <span>{"////// Dr. NGP Institute of Technology"}</span>
          <span
            style={{
              backgroundColor: "#FFF21A",
              color: "#171717",
              borderRadius: "9999px",
              padding: "8px 22px",
              fontWeight: 700,
            }}
          >
            IoT &amp; Web Apps
          </span>
        </div>
      </div>
    ),
    size
  );
}
