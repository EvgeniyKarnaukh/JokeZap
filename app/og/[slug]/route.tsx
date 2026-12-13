import { ImageResponse } from "next/og";
import { readJoke } from "../../../lib/feed/read";
import { clip, jokeTitle } from "../../../lib/reader/presentation";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const joke = slug === "site" ? undefined : await readJoke(slug);
  if (slug !== "site" && !joke)
    return new Response("Joke not found", { status: 404 });
  const download = new URL(request.url).searchParams.get("download") === "1";
  const setup = joke
    ? download
      ? joke.setup
      : clip(joke.setup, 520)
    : "Find your kind of funny.";
  const punchline = joke
    ? download
      ? joke.punchline
      : clip(joke.punchline, 260)
    : "Good jokes. Thoughtfully picked. Yours to share.";
  const width = download ? 1080 : 1200;
  const lines = (text: string) =>
    text
      .split("\n")
      .reduce((n, line) => n + Math.max(1, Math.ceil(line.length / 43)), 0);
  const height = download
    ? Math.max(630, 250 + (lines(setup) + lines(punchline)) * 44)
    : 630;
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        background: "#fafbf6",
        padding: download ? "60px 75px" : "46px 64px",
        fontFamily: "sans-serif",
        color: "#20231d",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          fontSize: 30,
          fontWeight: 700,
          color: "#587514",
          marginBottom: 30,
        }}
      >
        <svg
          width="30"
          height="38"
          viewBox="0 0 64 64"
          style={{ marginRight: 12 }}
        >
          <path d="M37 8 16 36h14l-3 21 21-29H34l3-20Z" fill="#587514" />
        </svg>
        JokeZap
        {joke && (
          <span style={{ marginLeft: 25, fontSize: 22, color: "#697063" }}>
            {jokeTitle(joke)}
          </span>
        )}
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          justifyContent: "center",
        }}
      >
        <div
          style={{
            fontSize: download ? 32 : setup.length > 350 ? 27 : 34,
            lineHeight: 1.35,
            whiteSpace: "pre-wrap",
          }}
        >
          {setup}
        </div>
        <div
          style={{
            fontSize: download ? 34 : 29,
            lineHeight: 1.3,
            fontWeight: 700,
            marginTop: 24,
            color: "#476311",
            whiteSpace: "pre-wrap",
          }}
        >
          {punchline}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          marginTop: 24,
          fontSize: 20,
          color: "#697063",
        }}
      >
        jokezap · Read. Laugh. Pass it on.
      </div>
    </div>,
    {
      width,
      height,
      headers: {
        "Cache-Control": "public, max-age=0, must-revalidate",
        ...(download
          ? { "Content-Disposition": `attachment; filename="${slug}.png"` }
          : {}),
      },
    },
  );
}
