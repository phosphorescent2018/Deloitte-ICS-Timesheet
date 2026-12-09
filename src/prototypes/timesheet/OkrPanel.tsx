import { useMemo, useState } from 'react';
import { useI18n } from './i18n';
import {
  importOkrMonth,
  keyInitiativeForKeyResult,
  keyResultOptionsForMonth,
  objectiveSummary,
  okrTemplate,
  type OkrState,
} from './lib/okr';
import { Icon, Modal } from './ui';

interface Props {
  okr: OkrState;
  defaultMonth: string;
  onChange: (okr: OkrState) => void;
}

function downloadText(name: string, content: string) {
  const url = URL.createObjectURL(
    new Blob([`\ufeff${content}`], { type: 'text/csv;charset=utf-8' }),
  );
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

function monthCount(state: OkrState, month: string) {
  const keyResults = state.keyResults.filter((result) => result.month === month);
  const keyResultIds = new Set(keyResults.map((result) => result.id));
  return {
    objectives: state.objectives.filter((objective) => objective.month === month).length,
    keyInitiatives: state.keyInitiatives.filter((initiative) => initiative.month === month).length,
    keyResults: keyResults.length,
    links: state.objectiveKeyResultLinks.filter((link) => keyResultIds.has(link.keyResultId)).length,
  };
}

export default function OkrPanel({ okr, defaultMonth, onChange }: Props) {
  const { lang } = useI18n();
  const [month, setMonth] = useState(defaultMonth);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const keyResults = useMemo(() => keyResultOptionsForMonth(okr, month), [okr, month]);
  const counts = useMemo(() => monthCount(okr, month), [okr, month]);

  const openImport = () => {
    setImportText('');
    setImportErrors([]);
    setImportOpen(true);
  };

  const runImport = () => {
    const result = importOkrMonth(okr, importText, month);
    if (!result.ok) {
      setImportErrors(result.errors);
      return;
    }
    onChange(result.state);
    setImportOpen(false);
    setStatus({
      ok: true,
      text: `${result.summary.month} 已导入：${result.summary.objectives} 个 O、${result.summary.keyInitiatives} 个 KI、${result.summary.keyResults} 个 KR、${result.summary.links} 条 O-KR 关系。`,
    });
  };

  return (
    <div className="okr-settings">
      <section className="card okr-card">
        <header className="okr-head">
          <div>
            <h2>月度 OKR 配置</h2>
            <p>{month}</p>
          </div>
          <div className="okr-actions">
            <label className="okr-month">
              <span>年月</span>
              <input
                type="month"
                value={month}
                onChange={(event) => {
                  setMonth(event.target.value);
                  setStatus(null);
                }}
              />
            </label>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => downloadText(`OKR配置模板_${month}.csv`, okrTemplate(month))}
            >
              <Icon.Download size={15} />
              下载模板
            </button>
            <button type="button" className="btn btn-brand" onClick={openImport}>
              <Icon.FileText size={15} />
              导入配置
            </button>
          </div>
        </header>

        <div className="okr-summary">
          <span>
            <strong>{counts.objectives}</strong> O
          </span>
          <span>
            <strong>{counts.keyResults}</strong> KR
          </span>
          <span>
            <strong>{counts.keyInitiatives}</strong> KI
          </span>
          <span>
            <strong>{counts.links}</strong> 条 O-KR 关系
          </span>
        </div>

        <div className="okr-table-wrap">
          <table className="okr-table">
            <thead>
              <tr>
                <th>KR 编号</th>
                <th>KR 内容</th>
                <th>KI</th>
                <th>关联 O（N:N）</th>
                <th>Owner / Partner</th>
              </tr>
            </thead>
            <tbody>
              {keyResults.map((option) => {
                const result = okr.keyResults.find((item) => item.id === option.id);
                if (!result) return null;
                const initiative = keyInitiativeForKeyResult(okr, result);
                return (
                  <tr key={option.id}>
                    <td>
                      <code>{result.code}</code>
                    </td>
                    <td>{result.title}</td>
                    <td>
                      <div className="okr-ki-cell">
                        <strong>{initiative?.title ?? '—'}</strong>
                        <small>{initiative?.code}</small>
                      </div>
                    </td>
                    <td>
                      <div className="okr-objectives">
                        {option.objectives.map((objective) => (
                          <span key={objective.id} title={objectiveSummary([objective])}>
                            {objective.code} · {objective.title}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <span className="okr-owner">
                        {result.owner} / {result.partner}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {keyResults.length === 0 ? (
                <tr>
                  <td className="okr-empty-cell" colSpan={5}>
                    {lang === 'zh' ? '当前月份还没有 KR 配置。' : 'No KR configuration for this month.'}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        {status ? (
          <p className={`okr-status${status.ok ? ' is-ok' : ' is-error'}`} role="status">
            {status.text}
          </p>
        ) : null}
      </section>

      {importOpen ? (
        <Modal
          title={`导入 ${month} OKR 配置`}
          subtitle="导入会覆盖所选月份的 O、KR、KI 与关联关系。"
          width={820}
          onClose={() => setImportOpen(false)}
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setImportOpen(false)}>
                取消
              </button>
              <button
                type="button"
                className="btn btn-brand"
                disabled={!importText.trim()}
                onClick={runImport}
              >
                导入并覆盖
              </button>
            </>
          }
        >
          <div className="okr-import">
            <label className="okr-file">
              <Icon.FileText size={17} />
              <span>选择 CSV / TSV 文件</span>
              <input
                type="file"
                accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain"
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  if (file.size > 2 * 1024 * 1024) {
                    setImportErrors(['配置文件不能超过 2MB。']);
                    return;
                  }
                  setImportText(await file.text());
                  setImportErrors([]);
                }}
              />
            </label>
            <p className="okr-import-hint">
              表头：年月、O编号、O内容、KR编号、KR内容、KI编号、KI内容、Owner、Partner
            </p>
            <textarea
              className="input okr-import-text"
              value={importText}
              placeholder="也可以直接粘贴表格内容"
              onChange={(event) => {
                setImportText(event.target.value);
                setImportErrors([]);
              }}
            />
            {importErrors.length > 0 ? (
              <ul className="okr-import-errors" role="alert">
                {importErrors.map((error, index) => (
                  <li key={`${index}-${error}`}>{error}</li>
                ))}
              </ul>
            ) : null}
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
