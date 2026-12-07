import Link from "next/link";
import type { Joke } from "../../lib/jokes";
import { categoryName } from "../../lib/jokes";

export function JokeTile({ joke, index = 0 }: { joke: Joke; index?: number }) {
  return (
    <Link
      className={`joke-tile joke-tile-${(index % 3) + 1}`}
      href={`/joke/${joke.slug}`}
    >
      <span className="tile-category">
        {joke.category_label ?? categoryName(joke.category)}
      </span>
      <span className="tile-setup">{joke.setup}</span>
      <span className="tile-punchline">{joke.punchline}</span>
      <span className="tile-arrow" aria-hidden="true">
        ↗
      </span>
    </Link>
  );
}
