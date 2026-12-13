import Document, {
  Html,
  Head,
  Main,
  NextScript,
} from "next/document";

export default class MyDocument extends Document {
  render() {
    return (
      <Html lang="en">
        <Head>
          <script
            dangerouslySetInnerHTML={{
              __html: `(function(){try{var value=localStorage.getItem("blog-font-step");var step=Number(value);if(value!==null&&Number.isInteger(step)&&step>=-10&&step<=10){document.documentElement.style.setProperty("--blog-font-scale",String(Math.pow(1.1,step)));}}catch(e){}})();`,
            }}
          />
          <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png" />
          <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
          {process.env.NEXT_PUBLIC_PREVIEW_PATH ? <meta name="robots" content="noindex,nofollow" /> : <script
            data-goatcounter="https://bogas04.goatcounter.com/count"
            async
            src="//gc.zgo.at/count.js"
          />}
          {/* RSS feed link */}
          <link rel="alternate" type="application/rss+xml" href="/blog.xml" />
        </Head>
        <body>
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}
