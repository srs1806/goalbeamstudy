import React from 'react';
import { getDynamicAcademicYear } from '../utils/academicYear';
import { SCREEN_SEO_MAP } from '../utils/seoMetadata';
import { ActiveScreen } from '../types/tracker';

interface SEOContentProps {
  onNavigate?: (screen: ActiveScreen) => void;
}

/**
 * Clean semantic landmark for screen readers and crawlers without hidden keyword-stuffing blocks.
 */
export const SEOContent: React.FC<SEOContentProps> = ({ onNavigate }) => {
  const academicYear = getDynamicAcademicYear();

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, screen: ActiveScreen) => {
    if (onNavigate) {
      e.preventDefault();
      onNavigate(screen);
    }
  };

  return (
    <nav className="sr-only" aria-label="Goalbeam Primary Sections">
      <p>
        Goalbeam — Free CBSE Class 10 Course &amp; Syllabus Tracker with direct official CBSE, NCERT &amp; DIKSHA links,
        PYQs, Sample Papers, SST Map Atlas inside Social Science, Digraj Singh Rajput SST Tests, and Exam Date-Sheet Planner for {academicYear}.
      </p>
      <ul>
        {(
          [
            ['dashboard', 'Home Dashboard'],
            ['chapters', 'Class 10 Chapters & Syllabus'],
            ['practice', 'Digraj Singh Rajput SST Tests'],
            ['planner', 'Exam Date-Sheet & Countdown'],
            ['resources', 'Official CBSE, NCERT & DIKSHA Links, PYQs & Sample Papers'],
            ['insights', 'Study Progress Analytics'],
            ['settings', 'Edit Profile & Settings'],
            ['onboarding', 'CBSE Class 10 Setup'],
          ] as Array<[ActiveScreen, string]>
        ).map(([screen, label]) => (
          <li key={screen}>
            <a
              href={SCREEN_SEO_MAP[screen]?.path || '/'}
              onClick={(e) => handleLinkClick(e, screen)}
            >
              {label}
            </a>
          </li>
        ))}
        <li>
          <a href="https://forms.gle/eewfQ26Tv169FLrQ9" target="_blank" rel="noopener noreferrer">
            Feedback &amp; Contact Us
          </a>
        </li>
      </ul>
    </nav>
  );
};
