import type { FeedOptions } from "../../lib/feed/model";
export const tones = {
  general: "General",
  family: "Family friendly",
  office: "Office friendly",
  dark: "Dark humour · 18+",
};
export function ReaderFilters({
  options,
  base,
}: {
  options: FeedOptions;
  base: string;
}) {
  return (
    <form className="reader-filters" action={base}>
      <input type="hidden" name="sort" value={options.sort} />
      {options.query && <input type="hidden" name="q" value={options.query} />}
      <label>
        Length
        <select name="length" defaultValue={options.length ?? ""}>
          <option value="">Any length</option>
          <option value="quick">Quick · up to 20 words</option>
          <option value="short">Short · 21–60 words</option>
          <option value="story">Story · over 60 words</option>
        </select>
      </label>
      <label>
        Tone
        <select name="tone" defaultValue={options.tone ?? ""}>
          <option value="">Any tone</option>
          {Object.entries(tones).map(([v, n]) => (
            <option key={v} value={v}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <button className="filter-pill">Apply filters</button>
    </form>
  );
}
