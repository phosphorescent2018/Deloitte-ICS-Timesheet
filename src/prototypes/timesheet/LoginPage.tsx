import { useEffect, useState } from 'react';
import { useI18n } from './i18n';
import mindigitalMark from './assets/mindigital-mark.svg';
import wecomMark from './assets/wecom.png';
import { Icon, Modal } from './ui';

interface Props {
  onLogin: () => void;
  onFeedback: (content: string) => void;
}

export default function LoginPage({ onLogin, onFeedback }: Props) {
  const { t, lang, setLang } = useI18n();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');

  useEffect(() => {
    if (!feedbackSent) return;
    const timer = window.setTimeout(() => setFeedbackSent(false), 2800);
    return () => window.clearTimeout(timer);
  }, [feedbackSent]);

  const submitFeedback = () => {
    const content = feedbackText.trim();
    if (!content) return;
    onFeedback(content);
    setFeedbackText('');
    setFeedbackOpen(false);
    setFeedbackSent(true);
  };

  return (
    <div className="login-page">
      <section className="login-brand">
        <div className="login-brand-head">
          <img src={mindigitalMark} alt="" />
          <div className="login-brand-name">
            Mindigital
            <span>GLOBAL DELIVERY CENTER</span>
          </div>
        </div>

        <div className="login-brand-copy">
          <span className="login-kicker">INTERNAL CLIENT SERVICE</span>
          <h1>{t('login.brandTitle')}</h1>
          <p>{t('login.brandSubtitle')}</p>
        </div>

        <div className="login-cert">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m9 12 2 2 4-5" />
            <path d="M12 3a9 9 0 1 0 9 9" />
          </svg>
          <div className="login-cert-copy">
            <strong>Certified to ISO27001:2022</strong>
            <span>Information Security Management System</span>
          </div>
        </div>

        <p className="login-copyright">© 2026 Mindigital</p>
      </section>

      <section className="login-panel">
        <div className="login-lang" role="group" aria-label={t('app.lang')}>
          <button
            type="button"
            className={lang === 'zh' ? 'is-active' : undefined}
            onClick={() => setLang('zh')}
          >
            中文
          </button>
          <button
            type="button"
            className={lang === 'en' ? 'is-active' : undefined}
            onClick={() => setLang('en')}
          >
            EN
          </button>
        </div>

        <div className="login-card">
          <h2>{t('login.title')}</h2>
          <p className="login-first-hint">{t('login.firstHint')}</p>
          <button type="button" className="login-submit" onClick={onLogin}>
            <img className="login-wecom" src={wecomMark} alt="" aria-hidden="true" />
            <span>{t('login.button')}</span>
            <Icon.ChevronRight size={16} />
          </button>

          <div className="login-account">
            <button
              type="button"
              className={`login-account-toggle${accountOpen ? ' is-open' : ''}`}
              aria-expanded={accountOpen}
              aria-controls="login-account-panel"
              onClick={() => setAccountOpen((current) => !current)}
            >
              <Icon.ChevronDown size={12} />
              <span>{accountOpen ? t('login.hideEmail') : t('login.emailCode')}</span>
            </button>

            {accountOpen ? (
              <div className="login-account-body" id="login-account-panel">
                <p className="login-account-note">{t('login.firstHint')}</p>
                <form
                  className="login-form login-account-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    onLogin();
                  }}
                >
                  <div className="login-email-row">
                    <input
                      className="login-input"
                      value={emailSent ? code : identifier}
                      placeholder={emailSent ? t('login.code') : t('login.email')}
                      aria-label={emailSent ? t('login.code') : t('login.email')}
                      autoComplete={emailSent ? 'one-time-code' : 'username'}
                      onChange={(event) =>
                        emailSent
                          ? setCode(event.target.value.toLowerCase())
                          : setIdentifier(event.target.value)
                      }
                    />
                    {!emailSent ? (
                      <button
                        type="button"
                        className="login-code-send"
                        disabled={!identifier.trim()}
                        onClick={() => setEmailSent(true)}
                      >
                        {t('login.sendCode')}
                      </button>
                    ) : null}
                  </div>
                  {emailSent ? (
                    <button
                      type="button"
                      className="login-email-change"
                      onClick={() => {
                        setEmailSent(false);
                        setCode('');
                      }}
                    >
                      {t('login.changeEmail')}
                    </button>
                  ) : null}
                  <button
                    className="login-email-submit"
                    type="submit"
                    disabled={!emailSent || code.length < 8}
                  >
                    {t('login.emailButton')}
                  </button>
                </form>
              </div>
            ) : null}
          </div>
        </div>

        <div className="login-meta-links">
          <button
            type="button"
            className="login-feedback"
            onClick={() => setFeedbackOpen(true)}
          >
            <Icon.Message size={14} />
            {t('feedback.entry')}
          </button>
        </div>
        {feedbackSent ? (
          <span className="login-feedback-sent" role="status">
            <Icon.Check size={16} />
            {t('feedback.sent')}
          </span>
        ) : null}
      </section>

      {feedbackOpen ? (
        <Modal
          title={t('feedback.title')}
          subtitle={t('feedback.subtitle')}
          width={520}
          onClose={() => setFeedbackOpen(false)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setFeedbackOpen(false)}
              >
                {t('btn.cancel')}
              </button>
              <button
                type="button"
                className="btn btn-brand"
                disabled={!feedbackText.trim()}
                onClick={submitFeedback}
              >
                {t('feedback.submit')}
              </button>
            </>
          }
        >
          <textarea
            className="feedback-input"
            autoFocus
            maxLength={1000}
            value={feedbackText}
            placeholder={t('feedback.placeholder')}
            onChange={(event) => setFeedbackText(event.target.value)}
          />
          <div className="feedback-count">{feedbackText.length}/1000</div>
        </Modal>
      ) : null}
    </div>
  );
}
