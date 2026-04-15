import { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { useNotify } from '../../context/NotificationContext';
import { api } from '../../lib/api';

const MIN_LENGTH = 30;

const ABOUT_HINTS = [
  'Расскажите о своём опыте и навыках, связанных с задачей',
  'Упомяните похожие проекты, которые вы выполняли',
  'Объясните, почему вас интересует именно эта задача',
];

const APPROACH_HINTS = [
  'Опишите ваш план: с чего начнёте, какие этапы пройдёте',
  'Укажите инструменты и технологии, которые будете использовать',
  'Назовите примерные сроки выполнения',
];

function CharCounter({ value, min }) {
  const len = value.trim().length;
  const ok = len >= min;
  return (
    <span className={`text-xs ${ok ? 'text-slate-400' : 'text-amber-500'}`}>
      {len} / {min} мин.
    </span>
  );
}

export default function ApplyModal({ isOpen, onClose, task, onSubmit }) {
  const { currentUser } = useApp();
  const notify = useNotify();
  const [aboutMe, setAboutMe] = useState('');
  const [approach, setApproach] = useState('');
  const [error, setError] = useState('');
  const [generating, setGenerating] = useState(false);

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) { setAboutMe(''); setApproach(''); setError(''); setGenerating(false); }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  if (!isOpen || !task) return null;

  const handleGenerateAI = async () => {
    if (!currentUser?.isPremium) {
      notify.error('Для использования ИИ-помощника необходима подписка Premium.');
      return;
    }

    try {
      setGenerating(true);
      setError('');
      const result = await api.generateApplication(task.id);
      setAboutMe(result.aboutMe);
      setApproach(result.approach);
      notify.success('Текст успешно сгенерирован ИИ! Не забудьте проверить и отредактировать его при необходимости.');
    } catch (err) {
      setError(err.message || 'Ошибка генерации текста.');
      notify.error('Не удалось сгенерировать текст.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (aboutMe.trim().length < MIN_LENGTH) {
      setError('Расскажите о себе подробнее (минимум 30 символов).');
      return;
    }
    if (approach.trim().length < MIN_LENGTH) {
      setError('Опишите ваш подход подробнее (минимум 30 символов).');
      return;
    }
    onSubmit({ aboutMe: aboutMe.trim(), approach: approach.trim() });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-7 py-5 border-b border-slate-100 flex items-start justify-between gap-4 relative">
          <div>
            <p className="text-xs font-semibold text-indigo-500 uppercase tracking-widest mb-1">Заявка на задачу</p>
            <h2 className="text-xl font-bold text-slate-800 leading-snug">{task.title}</h2>
            <p className="text-sm text-slate-400 mt-0.5">{task.companyName}</p>
          </div>
          
          <div className="flex items-center gap-3">
            {currentUser?.isPremium && (
              <button
                type="button"
                onClick={handleGenerateAI}
                disabled={generating}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-xl text-xs font-black uppercase tracking-widest shadow-lg shadow-indigo-500/20 hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:scale-100"
              >
                <span className={generating ? 'animate-spin' : ''}>✨</span>
                {generating ? 'Генерация...' : 'ИИ-Помощник'}
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors shrink-0 mt-0.5"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Tips banner */}
        <div className="mx-7 mt-5 p-4 bg-indigo-50 rounded-xl border border-indigo-100 flex gap-3">
          <svg className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-sm text-indigo-700 leading-relaxed">
            Компания получит вашу заявку и сможет связаться с вами в чате. Заявки с подробным
            описанием получают ответ <strong>в 3 раза чаще</strong>.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="px-7 py-5 space-y-6">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600 flex gap-2">
              <svg className="w-4 h-4 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.834-1.964-.834-2.732 0L3.07 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              {error}
            </div>
          )}

          {/* About me */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-7 h-7 rounded-lg bg-indigo-100 flex items-center justify-center shrink-0">
                <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <label className="text-sm font-bold text-slate-700">О себе</label>
            </div>

            <textarea
              className="input-field resize-none h-32 text-sm leading-relaxed"
              placeholder="Расскажите о себе, своём опыте и навыках, которые пригодятся для этой задачи..."
              value={aboutMe}
              onChange={e => setAboutMe(e.target.value)}
              maxLength={1000}
            />

            <div className="mt-1.5 flex items-start justify-between gap-4">
              <ul className="space-y-0.5">
                {ABOUT_HINTS.map(h => (
                  <li key={h} className="flex items-start gap-1.5 text-xs text-slate-400">
                    <span className="text-indigo-300 mt-0.5">•</span>
                    {h}
                  </li>
                ))}
              </ul>
              <CharCounter value={aboutMe} min={MIN_LENGTH} />
            </div>
          </div>

          {/* Approach */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-7 h-7 rounded-lg bg-violet-100 flex items-center justify-center shrink-0">
                <svg className="w-4 h-4 text-violet-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                </svg>
              </div>
              <label className="text-sm font-bold text-slate-700">Мой подход к задаче</label>
            </div>

            <textarea
              className="input-field resize-none h-36 text-sm leading-relaxed"
              placeholder="Опишите, как вы планируете выполнить задачу: этапы работы, инструменты, сроки..."
              value={approach}
              onChange={e => setApproach(e.target.value)}
              maxLength={1500}
            />

            <div className="mt-1.5 flex items-start justify-between gap-4">
              <ul className="space-y-0.5">
                {APPROACH_HINTS.map(h => (
                  <li key={h} className="flex items-start gap-1.5 text-xs text-slate-400">
                    <span className="text-violet-300 mt-0.5">•</span>
                    {h}
                  </li>
                ))}
              </ul>
              <CharCounter value={approach} min={MIN_LENGTH} />
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2 border-t border-slate-100">
            <button type="submit" className="btn-primary flex-1 py-3">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
              Отправить заявку
            </button>
            <button type="button" onClick={onClose} className="btn-secondary px-6">
              Отмена
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
