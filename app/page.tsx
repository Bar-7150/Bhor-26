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
      <div className="relative" id="top">
        <OpeningStage />
        <main id="main" tabIndex={-1}>
          <section className="issue" aria-label="ভোর ২৬">
            <div className="issue-sticky">
              <IssueGlyphBackdrop />
              <div className="issue-track">
                <div className="issue-lead" aria-hidden="true" />
                <div className="issue-panel">
                  <div className="issue-content content-width">
                    <p className="issue-bengali" lang="bn">
                      ভোর<span>২৬</span>
                    </p>
                    <div className="issue-book-slot flex flex-col items-center gap-6 md:gap-7">
                      <IssueBook3D />
                      <IssueBookActions />
                    </div>
                    <div className="issue-archive-slot">
                      <IssueArchiveButton />
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div id="issue" className="issue-anchor" tabIndex={-1} aria-hidden="true" />
          </section>
        </main>
        <DitheredFooter />
        <MotionStory />
      </div>
    </>
  );
}
