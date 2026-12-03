import React, { useState } from 'react';
import { Star, CheckCircle2, Send, X, ArrowRight, Sparkles, MessageSquare, Heart } from 'lucide-react';

interface LogoutFeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  onReLogin: () => void;
  username?: string;
}

const CATEGORIES = [
  'Compiler & Build Speed',
  'Hardware Flashing & WebSerial',
  'Serial Plotter & Oscilloscope',
  'GDB & SVD Register Debugger',
  'UI Themes & Readability',
  'AI Firmware Assistant',
  'Overall Platform Experience'
];

const RATING_LABELS: { [key: number]: string } = {
  1: 'Needs Improvement ⚠️',
  2: 'Fair 🛠️',
  3: 'Good 👍',
  4: 'Very Good 🚀',
  5: 'Exceptional! 🌟'
};

export const LogoutFeedbackModal: React.FC<LogoutFeedbackModalProps> = ({
  isOpen,
  onClose,
  onReLogin,
  username
}) => {
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [selectedCategory, setSelectedCategory] = useState<string>('Overall Platform Experience');
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await fetch('http://localhost:3001/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating,
          category: selectedCategory,
          comment,
          username: username || 'Logged Out User'
        })
      });
      setIsSubmitted(true);
      setTimeout(() => {
        // give user 2.5s to see thank you screen before closing or let them close
      }, 2500);
    } catch (err) {
      console.error('Failed to send feedback:', err);
      setIsSubmitted(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Top Glow bar */}
        <div style={styles.topAccentGlow} />

        {/* Close icon */}
        <button onClick={onClose} style={styles.closeBtn} title="Close / Dismiss">
          <X size={16} color="var(--text-secondary)" />
        </button>

        {isSubmitted ? (
          <div style={styles.successState}>
            <div style={styles.successIconWrapper}>
              <Heart size={32} color="#f472b6" />
            </div>
            <h2 style={styles.successTitle}>Thank You for Your Feedback!</h2>
            <p style={styles.successDesc}>
              Your response has been saved directly to our development lab. It helps us fine-tune EmbedXLab for high-performance bare-metal embedded engineering.
            </p>
            <div style={styles.successActions}>
              <button onClick={onClose} style={styles.primaryBtn}>
                Explore Landing Page <ArrowRight size={14} style={{ marginLeft: 6 }} />
              </button>
              <button onClick={onReLogin} style={styles.secondaryBtn}>
                Sign In Again
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={styles.formContainer}>
            {/* Header / Signout confirmation */}
            <div style={styles.header}>
              <div style={styles.signoutBadge}>
                <CheckCircle2 size={13} color="#2da44e" />
                <span>You have been securely signed out</span>
              </div>
              <h2 style={styles.title}>How was your EmbedXLab experience?</h2>
              <p style={styles.subtitle}>
                We'd love to hear how your compilation, hardware testing, or debugging session went today.
              </p>
            </div>

            {/* Interactive 5-Star Rating */}
            <div style={styles.ratingSection}>
              <div style={styles.sectionLabel}>YOUR RATING:</div>
              <div style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((star) => {
                  const isFilled = (hoverRating || rating) >= star;
                  return (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setRating(star)}
                      style={styles.starBtn}
                    >
                      <Star
                        size={28}
                        color={isFilled ? '#e3b341' : 'var(--border-color)'}
                        fill={isFilled ? '#e3b341' : 'transparent'}
                        style={{ transition: 'transform 0.15s ease, color 0.15s ease' }}
                      />
                    </button>
                  );
                })}
                <span style={styles.ratingLabelBadge}>
                  {RATING_LABELS[hoverRating || rating]}
                </span>
              </div>
            </div>

            {/* Category Select Pills */}
            <div style={styles.categorySection}>
              <div style={styles.sectionLabel}>WHAT WOULD YOU LIKE TO HIGHLIGHT?</div>
              <div style={styles.categoryPills}>
                {CATEGORIES.map((cat) => {
                  const isSelected = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      style={{
                        ...styles.categoryPill,
                        backgroundColor: isSelected ? 'rgba(56, 139, 253, 0.18)' : 'var(--bg-app)',
                        borderColor: isSelected ? 'var(--color-accent)' : 'var(--border-color)',
                        color: isSelected ? 'var(--color-accent)' : 'var(--text-secondary)',
                        fontWeight: isSelected ? 600 : 400
                      }}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Feedback Message Input */}
            <div style={styles.commentSection}>
              <div style={styles.sectionLabel}>FEEDBACK & SUGGESTIONS (OPTIONAL):</div>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="What did you like? What features or hardware boards would you like us to add next? Any bugs or performance issues?"
                style={styles.textarea}
                rows={3}
              />
            </div>

            {/* Action Buttons */}
            <div style={styles.actionRow}>
              <button
                type="button"
                onClick={onClose}
                style={styles.skipBtn}
              >
                Skip & View Landing Page
              </button>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  onClick={onReLogin}
                  style={styles.secondaryBtn}
                >
                  Sign In Again
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={styles.primaryBtn}
                >
                  {isSubmitting ? (
                    'Sending...'
                  ) : (
                    <>
                      <span>Send Feedback</span>
                      <Send size={13} style={{ marginLeft: 6 }} />
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(5, 7, 12, 0.78)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    backdropFilter: 'blur(8px)',
    animation: 'fadeIn 0.2s ease-out'
  },
  modal: {
    width: '92vw',
    maxWidth: '560px',
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-color)',
    borderRadius: '14px',
    boxShadow: '0 24px 70px rgba(0, 0, 0, 0.75), 0 0 30px rgba(56, 139, 253, 0.15)',
    position: 'relative',
    overflow: 'hidden'
  },
  topAccentGlow: {
    height: '3px',
    width: '100%',
    background: 'linear-gradient(90deg, #38bdf8 0%, #a855f7 50%, #2da44e 100%)'
  },
  closeBtn: {
    position: 'absolute',
    top: '12px',
    right: '12px',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '6px',
    borderRadius: '6px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10
  },
  formContainer: {
    padding: '24px 28px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },
  header: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  signoutBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '11px',
    color: '#2da44e',
    backgroundColor: 'rgba(45, 164, 78, 0.12)',
    border: '1px solid rgba(45, 164, 78, 0.3)',
    borderRadius: '20px',
    padding: '3px 10px',
    width: 'fit-content',
    fontWeight: 600
  },
  title: {
    margin: '4px 0 0 0',
    fontSize: '18px',
    fontWeight: 700,
    color: 'var(--text-primary)',
    letterSpacing: '-0.3px'
  },
  subtitle: {
    margin: 0,
    fontSize: '12px',
    color: 'var(--text-secondary)',
    lineHeight: '1.45'
  },
  ratingSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  sectionLabel: {
    fontSize: '10px',
    fontWeight: 700,
    color: 'var(--text-secondary)',
    letterSpacing: '0.6px'
  },
  starsRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px'
  },
  starBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '2px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  ratingLabelBadge: {
    marginLeft: '10px',
    fontSize: '11.5px',
    fontWeight: 600,
    color: 'var(--text-primary)',
    backgroundColor: 'var(--bg-app)',
    border: '1px solid var(--border-subtle)',
    padding: '3px 9px',
    borderRadius: '6px'
  },
  categorySection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  categoryPills: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px'
  },
  categoryPill: {
    padding: '4px 10px',
    borderRadius: '6px',
    border: '1px solid',
    fontSize: '11px',
    cursor: 'pointer',
    transition: 'all 0.15s ease'
  },
  commentSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  textarea: {
    backgroundColor: 'var(--bg-app)',
    border: '1px solid var(--border-color)',
    borderRadius: '8px',
    color: 'var(--text-primary)',
    fontSize: '12px',
    padding: '8px 12px',
    fontFamily: 'inherit',
    resize: 'none',
    outline: 'none',
    lineHeight: '1.45'
  },
  actionRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: '6px',
    borderTop: '1px solid var(--border-subtle)',
    gap: '8px'
  },
  skipBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary)',
    fontSize: '11.5px',
    cursor: 'pointer',
    padding: '6px 4px',
    textDecoration: 'underline',
    textUnderlineOffset: '2px'
  },
  secondaryBtn: {
    backgroundColor: 'var(--bg-app)',
    border: '1px solid var(--border-color)',
    borderRadius: '6px',
    color: 'var(--text-primary)',
    fontSize: '11.5px',
    fontWeight: 600,
    padding: '6px 12px',
    cursor: 'pointer'
  },
  primaryBtn: {
    backgroundColor: 'var(--color-accent)',
    border: 'none',
    borderRadius: '6px',
    color: '#ffffff',
    fontSize: '11.5px',
    fontWeight: 600,
    padding: '6px 14px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center'
  },
  successState: {
    padding: '40px 32px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    gap: '12px'
  },
  successIconWrapper: {
    width: '60px',
    height: '60px',
    borderRadius: '50%',
    backgroundColor: 'rgba(244, 114, 182, 0.15)',
    border: '1px solid rgba(244, 114, 182, 0.3)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '4px'
  },
  successTitle: {
    margin: 0,
    fontSize: '20px',
    fontWeight: 700,
    color: 'var(--text-primary)'
  },
  successDesc: {
    margin: 0,
    fontSize: '12.5px',
    color: 'var(--text-secondary)',
    lineHeight: '1.55',
    maxWidth: '420px'
  },
  successActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginTop: '12px'
  }
};
