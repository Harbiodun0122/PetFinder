import type { Metadata } from "next";
import Link from "next/link";
import { PetImage } from "@/components/PetImage";
import { Prose } from "@/components/Prose";
import { photo } from "@/lib/db/seed";

export const metadata: Metadata = { title: "About Us", description: "How PetFinder cares for its animals and helps you choose." };

export default function About() {
  return (
    <>
      <Prose title="About PetFinder" intro="We are a pet store that sells its own animals directly. There are no third-party sellers, so one team is accountable for every listing."
        sections={[
          ["How we care for them", "Animals are housed according to their needs, fed properly and checked before they are listed. What we know about each one's health is written on its page."],
          ["How we help you choose", "A husky in a small flat or a horse without stabling makes nobody happy. We ask about your space, time, experience and budget, and say so if we think a pet isn't right for you."],
          ["What we won't sell", "We only list animals we're permitted to sell. Every listing is reviewed before it is published, and protected species are not offered without the required permits."],
        ]} />
      <div className="wrap max-w-3xl">
        <PetImage src={photo("goldenLie", 1280)} alt="A golden retriever lying on grass" className="aspect-[16/9] w-full rounded-3xl" />
        <Link href="/contact" className="btn btn-primary mt-8">Talk to us</Link>
      </div>
    </>
  );
}
