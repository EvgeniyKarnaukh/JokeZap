export const metadata = { title: "Community terms" };
export default function Terms() {
  return (
    <main className="page-width admin-page">
      <h1>Community terms</h1>
      <p>JokeZap is a curated humour site operated by Axion Web Studio Ltd.</p>
      <h2>Suggesting jokes</h2>
      <p>
        Submit only material you created or have permission to share. By
        submitting, you allow JokeZap to edit, publish and distribute the
        selected joke, including in newsletters, with your public author
        attribution. You keep ownership of your original work.
      </p>
      <p>
        Do not submit threats, targeted harassment, private personal
        information, sexual content involving children, or material you have no
        right to publish. We may reject or remove submissions. Publication is an
        editorial choice and is not guaranteed.
      </p>
      <h2>Ratings and conduct</h2>
      <p>
        Rate honestly. Do not automate votes, create duplicate identities to
        manipulate rankings, or misuse the site. We may restrict abuse and
        revise ranking methods.
      </p>
      <h2>Attribution and concerns</h2>
      <p>
        If a joke infringes your rights or needs review, contact Axion Web
        Studio through{" "}
        <a className="text-link" href="https://www.axo.ie">
          axo.ie
        </a>{" "}
        and include its permanent link.
      </p>
    </main>
  );
}
