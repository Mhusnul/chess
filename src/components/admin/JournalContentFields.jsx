import { BookOpen, Compass, Crown, Plus, Swords, X } from "lucide-react";
import {
  RB_DANGER_BTN,
  RB_INPUT,
  RB_SECONDARY_BTN,
  RbField,
  RbSection,
} from "./FormKit";
import {
  EMPTY_GAME_ANALYSIS,
  EMPTY_PILLAR,
  EMPTY_REPERTOIRE_ITEM,
} from "../../utils/trainingJournal";

export const PILLAR_FIELDS = [
  {
    key: "fundamental",
    label: "Fundamental",
    icon: BookOpen,
    placeholder: "mis. Sparing 30+30, Strategical Thinking in Game",
  },
  {
    key: "strategy",
    label: "Strategy",
    icon: Compass,
    placeholder: "mis. Strategy Thinking for Advance Player",
  },
  {
    key: "tactics",
    label: "Taktik / Kalkulasi",
    icon: Swords,
    placeholder: "mis. Kalkulasi - Destroy the Defend Pawn",
  },
  {
    key: "endgame",
    label: "Endgame",
    icon: Crown,
    placeholder: "mis. Bishop vs Knight Endgame",
  },
];

/**
 * Reusable Repertoire + 4 Pillars + Game Analysis form fields shared between
 * AdminSchedule (in-place completion journal) and AdminJournals.
 */
const JournalContentFields = ({ journal, onChange }) => {
  const repertoire =
    Array.isArray(journal.repertoire) && journal.repertoire.length > 0
      ? journal.repertoire
      : [{ ...EMPTY_REPERTOIRE_ITEM }];
  const gameAnalysis = journal.game_analysis || EMPTY_GAME_ANALYSIS;

  const updateRepRow = (idx, key, val) => {
    onChange({
      ...journal,
      repertoire: repertoire.map((item, i) =>
        i === idx ? { ...item, [key]: val } : item,
      ),
    });
  };

  const addRepRow = () => {
    onChange({
      ...journal,
      repertoire: [...repertoire, { ...EMPTY_REPERTOIRE_ITEM }],
    });
  };

  const removeRepRow = (idx) => {
    onChange({
      ...journal,
      repertoire:
        repertoire.length <= 1
          ? [{ ...EMPTY_REPERTOIRE_ITEM }]
          : repertoire.filter((_, i) => i !== idx),
    });
  };

  const updatePillar = (pillarKey, field, val) => {
    onChange({
      ...journal,
      [pillarKey]: { ...(journal[pillarKey] || EMPTY_PILLAR), [field]: val },
    });
  };

  const updateGameAnalysis = (field, val) => {
    onChange({
      ...journal,
      game_analysis: { ...gameAnalysis, [field]: val },
    });
  };

  return (
    <>
      <RbSection title="Repertoar Pembukaan">
        <div className="space-y-2.5">
          {repertoire.map((rep, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 gap-2 rounded-xl border border-white/[0.08] bg-[#0a0a0e] p-3 sm:grid-cols-[0.75fr_1.4fr_0.85fr_1.2fr_auto]"
            >
              <input
                className={`${RB_INPUT} font-mono text-xs`}
                placeholder="Mv (6. Bg5)"
                value={rep.move || ""}
                onChange={(e) => updateRepRow(idx, "move", e.target.value)}
              />
              <input
                className={`${RB_INPUT} text-xs`}
                placeholder="Repertoar (Sicilian Classic)"
                value={rep.opening || ""}
                onChange={(e) => updateRepRow(idx, "opening", e.target.value)}
              />
              <select
                className={`${RB_INPUT} text-xs`}
                value={rep.side || "White"}
                onChange={(e) => updateRepRow(idx, "side", e.target.value)}
              >
                <option value="White">for White</option>
                <option value="Black">for Black</option>
                <option value="-">-</option>
              </select>
              <input
                className={`${RB_INPUT} text-xs`}
                placeholder="Variasi (opsional)"
                value={rep.variation || ""}
                onChange={(e) => updateRepRow(idx, "variation", e.target.value)}
              />
              <button
                type="button"
                onClick={() => removeRepRow(idx)}
                title="Hapus baris"
                className={`${RB_DANGER_BTN} h-10 w-10 px-0`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={addRepRow}
            className={`${RB_SECONDARY_BTN} h-8`}
          >
            <Plus className="h-3.5 w-3.5 text-[#B19EEF]" />
            <span>Tambah Baris Repertoar</span>
          </button>
        </div>
      </RbSection>

      <RbSection title="Materi Latihan (4 Pilar)">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {PILLAR_FIELDS.map((pf) => {
            const Icon = pf.icon;
            const val = journal[pf.key] || EMPTY_PILLAR;
            return (
              <div
                key={pf.key}
                className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#0a0a0e] p-3.5"
              >
                <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-300">
                  <Icon className="h-3.5 w-3.5 text-[#B19EEF]" />
                  <span>{pf.label}</span>
                </div>
                <textarea
                  rows={2}
                  className={`${RB_INPUT} text-xs leading-relaxed`}
                  placeholder={pf.placeholder}
                  value={val.topic || ""}
                  onChange={(e) => updatePillar(pf.key, "topic", e.target.value)}
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    className={`${RB_INPUT} text-xs`}
                    placeholder="Hal (opsional)"
                    value={val.page || ""}
                    onChange={(e) => updatePillar(pf.key, "page", e.target.value)}
                  />
                  <input
                    className={`${RB_INPUT} text-xs`}
                    placeholder="Diag. / Sumber"
                    value={val.diagram || ""}
                    onChange={(e) =>
                      updatePillar(pf.key, "diagram", e.target.value)
                    }
                  />
                </div>
              </div>
            );
          })}
        </div>
      </RbSection>

      <RbSection title="Analisa Game & Turnamen">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <RbField label="Game / Partai" hint="mis. Game 1-4 / Babak 10-12">
            <input
              className={RB_INPUT}
              placeholder="mis. Sparing Irwanto vs Zach"
              value={gameAnalysis.game || ""}
              onChange={(e) => updateGameAnalysis("game", e.target.value)}
            />
          </RbField>
          <RbField label="Turnamen / Event" hint="mis. Kejurda / Japfa">
            <input
              className={RB_INPUT}
              placeholder="mis. PERCASI INVITATION 2026"
              value={gameAnalysis.tournament || ""}
              onChange={(e) => updateGameAnalysis("tournament", e.target.value)}
            />
          </RbField>
        </div>
        <RbField label="Analisa Game">
          <textarea
            rows={3}
            className={`${RB_INPUT} leading-relaxed`}
            placeholder="mis. Analisa Tugas Strategy, koreksi gameplay, atau evaluasi blunder..."
            value={gameAnalysis.analysis || ""}
            onChange={(e) => updateGameAnalysis("analysis", e.target.value)}
          />
        </RbField>
        <RbField label="Link Lichess / Chess.com (Opsional)">
          <input
            type="url"
            className={`${RB_INPUT} font-mono text-xs`}
            placeholder="https://lichess.org/study/..."
            value={gameAnalysis.link || ""}
            onChange={(e) => updateGameAnalysis("link", e.target.value)}
          />
        </RbField>
      </RbSection>
    </>
  );
};

export default JournalContentFields;
