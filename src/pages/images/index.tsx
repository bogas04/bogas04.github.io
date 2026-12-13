import { GetStaticProps } from "next";
import Head from "next/head";
import { useMemo } from "react";

import SeoTags from "../../components/SeoTags";
import GalleryCategoryFilter from "../../components/gallery/GalleryCategoryFilter";
import GalleryFrame from "../../components/gallery/GalleryFrame";
import { packGallery, unpackGallery, type PackedGallery } from "../../utils/gallery";
import { getGalleryManifest } from "../../utils/gallery-server";

export const getStaticProps: GetStaticProps<{ manifest: PackedGallery }> = () => ({
  props: { manifest: packGallery(getGalleryManifest()) },
});

export default function GalleryIndex({ manifest }: { manifest: PackedGallery }) {
  const gallery = useMemo(() => unpackGallery(manifest), [manifest]);
  return (
    <GalleryFrame>
      <Head><link rel="alternate" type="application/rss+xml" title="Images (RSS)" href="/images.xml" /><link rel="alternate" type="application/atom+xml" title="Images (Atom)" href="/images.atom" /></Head>
      <SeoTags
        title="Pictures — bogas04"
        description="bogas04's photo library."
        pageUrl="https://bogas04.fyi/images/"
      />
      <main>
        <GalleryCategoryFilter manifest={gallery} />
      </main>
    </GalleryFrame>
  );
}
