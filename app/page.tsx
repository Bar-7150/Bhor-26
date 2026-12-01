import Link from 'next/link';
import DitheredFooter from '@/components/DitheredFooter';
import IssueArchiveButton from '@/components/IssueArchiveButton';
import IssueBook3D from '@/components/IssueBook3D';
import IssueBookActions from '@/components/IssueBookActions';
import IssueGlyphBackdrop from '@/components/IssueGlyphBackdrop';
import MotionStory from '@/components/MotionStory';
import OpeningStage from '@/components/OpeningStage';

export default function Home() {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <OpeningStage />
      <div className="relative">
        <main id="main" tabIndex={-1}>
          <div className="story-sequence" id="top">
            <div className="story-sticky">
              <section className="hero" id="hero" aria-labelledby="hero-title">
                <header className="masthead flex items-center justify-between">
                  <a className="wordmark" href="#top" aria-label="Bhor, back to top">Bhor<span>.</span></a>
                  <nav aria-label="Main navigation">
                    <a href="#issue">Magazine</a>
                    <Link href="/read">Read</Link>
                    <Link href="/archive">Archive</Link>
                  </nav>
                </header>
                <div className="hero-art" aria-hidden="true">
                  <img data-bloom-stage src="/assets/bloom-bud.webp" alt="" width="700" height="714" fetchPriority="high" />
                  <img data-bloom-stage src="/assets/bloom-opening.webp" alt="" width="700" height="689" decoding="async" />
                  <img data-bloom-stage src="/assets/bloom-open.webp" alt="" width="700" height="698" decoding="async" />
                </div>
                <div className="hero-content">
                  <h1 id="hero-title">Bhor <em>’26</em></h1>
                  <p>A magazine of writing and art.</p>
                  <a className="action" href="#issue">Read the magazine <span aria-hidden="true">↘</span></a>
                </div>
                <div className="hero-baseline" aria-hidden="true"></div>
              </section>
              <section className="issue" aria-label="ভোর ২৬">
                <div className="issue-panel">
                  <IssueGlyphBackdrop />
                  <div className="issue-content content-width">
                    <p className="issue-bengali" lang="bn">
                      ভোর<span>২৬</span>
                    </p>
                    <div className="issue-book-slot flex flex-col items-center gap-4">
                      <IssueBook3D />
                      <IssueBookActions />
                    </div>
                    <div className="issue-archive-slot">
                      <IssueArchiveButton />
                    </div>
                  </div>
                </div>
              </section>
            </div>
            <div id="issue" className="story-issue-anchor" tabIndex={-1} aria-hidden="true" />
          </div>
        </main>
        <DitheredFooter />
        <MotionStory />
      </div>
    </>
  );
}
