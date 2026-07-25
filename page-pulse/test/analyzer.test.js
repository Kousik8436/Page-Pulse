const { parseHtml } = require("../analyzer");

describe("parseHtml", () => {
  test("happy path: extracts all fields from a well-formed page", () => {
    const html = `
      <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>OpenAI</title>
          <meta name="description" content="AI for everyone">
        </head>
        <body>
          <h1>Welcome</h1>
          <h1>Products</h1>
          <img src="cat.png">
          <img src="dog.png" alt="Dog">
          <p>Hello world this is a page</p>
        </body>
      </html>
    `;

    const result = parseHtml(html);

    expect(result.title).toBe("OpenAI");
    expect(result.metaDescription).toBe("AI for everyone");
    expect(result.hasLang).toBe(true);
    expect(result.hasViewport).toBe(true);
    expect(result.hasCharset).toBe(true);
    expect(result.h1Count).toBe(2);
    expect(result.imagesMissingAlt).toBe(1); // cat.png has no alt
    expect(result.wordCount).toBeGreaterThan(0);
  });

  test("failure case: page with no <title>, no meta description, no images", () => {
    const html = `
      <html>
        <head></head>
        <body>
          <p>Just some text, nothing else here.</p>
        </body>
      </html>
    `;

    const result = parseHtml(html);

    expect(result.title).toBeNull();
    expect(result.metaDescription).toBeNull();
    expect(result.hasLang).toBe(false);
    expect(result.hasViewport).toBe(false);
    expect(result.hasCharset).toBe(false);
    expect(result.h1Count).toBe(0);
    expect(result.imagesMissingAlt).toBe(0);
    expect(result.wordCount).toBeGreaterThan(0);
  });

  test("failure case: script/style content is not counted as words, and alt=\"\" counts as missing", () => {
    const html = `
      <html>
        <head><title>Test</title></head>
        <body>
          <style>.hidden { display: none; }</style>
          <script>var shouldNotBeCounted = "lots of fake words here";</script>
          <img src="a.png" alt="">
          <p>Only these three words count</p>
        </body>
      </html>
    `;

    const result = parseHtml(html);

    expect(result.title).toBe("Test");
    expect(result.imagesMissingAlt).toBe(1); // empty alt counts as missing
    // "Only these three words count" -> 5 words, none from script/style
    expect(result.wordCount).toBe(5);
  });
});
