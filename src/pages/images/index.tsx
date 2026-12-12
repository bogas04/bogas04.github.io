import PicturesHub from "../../components/gallery/PicturesHub";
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
        title="Pictures — divjot"
        description="Divjot's photo library."
        pageUrl="https://bogas04.fyi/images/"
      />
      <main>
        <PicturesHub gallery={gallery} />
        <div id="library"><GalleryCategoryFilter manifest={gallery} /></div>
      </main>
    </GalleryFrame>
  );
}
