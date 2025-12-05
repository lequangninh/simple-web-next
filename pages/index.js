// pages/index.js
import Head from "next/head";

// Helper to fetch a table from Airtable
async function fetchTable(baseId, tableName, token, params = "") {
  const headers = {
    Authorization: `Bearer ${token}`
  };

  const url = `https://api.airtable.com/v0/${baseId}/${encodeURIComponent(
    tableName
  )}${params}`;

  const res = await fetch(url, { headers });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(
      `Failed to fetch ${tableName}: ${res.status} ${res.statusText}\n${text}`
    );
  }

  const json = await res.json();
  return json.records;
}

export async function getStaticProps() {
  const { AIRTABLE_TOKEN, AIRTABLE_BASE_ID } = process.env;

  if (!AIRTABLE_TOKEN || !AIRTABLE_BASE_ID) {
    throw new Error(
      "Missing AIRTABLE_TOKEN or AIRTABLE_BASE_ID environment variables"
    );
  }

  const globalsRecords = await fetchTable(
    AIRTABLE_BASE_ID,
    "Globals",
    AIRTABLE_TOKEN,
    "?maxRecords=1"
  );
  const sectionsRecords = await fetchTable(
    AIRTABLE_BASE_ID,
    "Sections",
    AIRTABLE_TOKEN
  );

  const globals = globalsRecords[0]?.fields ?? {};

  const sections = sectionsRecords
    .map((rec) => ({
      id: rec.id,
      ...rec.fields
    }))
    .sort((a, b) => (a.Order || 0) - (b.Order || 0));

  return {
    props: {
      globals: {
        heroTitle: globals["Hero Title"] || "",
        heroSubtitle: globals["Hero Subtitle"] || "",
        seoTitle:
          globals["SEO Title"] || globals["Hero Title"] || "Simple Web",
        seoDescription: globals["SEO Description"] || "",
        footerText: globals["Footer Text"] || ""
      },
      sections
    },
    // Rebuild at most once every 60 seconds when there is traffic
    revalidate: 60
  };
}

export default function Home({ globals, sections }) {
  return (
    <>
      <Head>
        <title>{globals.seoTitle}</title>
        {globals.seoDescription && (
          <meta name="description" content={globals.seoDescription} />
        )}
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      </Head>

      <header className="site-header">
        <div className="container">
          <h1>{globals.heroTitle}</h1>
          <p className="subtitle">{globals.heroSubtitle}</p>
        </div>
      </header>

      <main className="container">
        {sections.map((section) => (
          <section
            key={section.id}
            className={`card${section.Highlight ? " highlight" : ""}`}
          >
            <h2>{section.Title}</h2>
            {section.Body && <p>{section.Body}</p>}
            <ul>
              {[section["Bullet 1"], section["Bullet 2"], section["Bullet 3"]]
                .filter(Boolean)
                .map((bullet, idx) => (
                  <li key={idx}>{bullet}</li>
                ))}
            </ul>
          </section>
        ))}
      </main>

      <footer className="site-footer">
        <div className="container">
          <p>{globals.footerText}</p>
        </div>
      </footer>
    </>
  );
}
