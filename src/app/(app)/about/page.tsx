import Link from "next/link";

export const metadata = { title: "About the experiment" };

export default function About() {
  const donate = process.env.NEXT_PUBLIC_DONATE_URL || "#";
  return (
    <div className="gutter pt-16 max-w-3xl">
      <div className="label text-ink-60 mb-3">About the experiment</div>
      <h1 className="heading text-[clamp(32px,5vw,64px)] mb-12">Taking the mystery out of learning something new.</h1>
      <div className="space-y-6 text-[18px] max-w-[60ch]">
        <p>
          Getting into surfing, cooking, a new language or a new country can feel like a closed world that only insiders understand. The Learning Curve is an open, human experiment that shows anyone what the road really looks like, from real people who have walked it, so they can see it&apos;s achievable. And it connects them with those people.
        </p>
        <h2 className="heading text-[24px] pt-6">How the curves are made</h2>
        <p>
          Everyone who draws a topic draws two lines over the same stretch of time: how good they got, and how it felt. We put all of those drawings on top of each other and trace the middle of them. That line is &ldquo;the typical path&rdquo;. The soft band around it is where most people are: half of everyone sits inside it.
        </p>
        <p>
          We only show a point on the curve once at least five people have drawn it, and any filtered view with fewer than five people shows nothing at all, so nobody can be singled out. Details people add about themselves are only ever shown as groups.
        </p>
        <h2 className="heading text-[24px] pt-6">The rules</h2>
        <p>
          Drawing is open to everyone, no account needed. Leaving a story on a curve needs an account, so people can find each other. Anything with three reports is hidden until a human looks at it. Adult topics are welcome like any other, because they&apos;re part of life.
        </p>
        <h2 className="heading text-[24px] pt-6">Support it</h2>
        <p>
          The site is free and has no ads. Unlimited curves is the whole point. If it helped you, <a href={donate} target="_blank" rel="noreferrer" className="underline underline-offset-4">buy me a coffee →</a>
        </p>
        <div className="pt-8 flex gap-6">
          <Link href="/" className="arrow-link">Back to the front door →</Link>
          <Link href="/exhibition#curves" className="arrow-link">Into the exhibition →</Link>
        </div>
      </div>
    </div>
  );
}
