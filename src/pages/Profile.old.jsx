import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useNotify } from '../context/NotificationContext';
import { calculateStudentLevel, getRoleName, getApplicantIds, getApplicantEntry } from '../lib/db';
import { api } from '../lib/api';
import Modal from '../components/ui/Modal';
import { StarRating, ReviewsSection } from '../components/ui/Reviews';

const avatarGradient = { student: 'from-indigo-400 to-violet-500', mentor: 'from-teal-400 to-cyan-500', company: 'from-amber-400 to-orange-500' };

const statusConfig = {
  'Open': { label: 'Открыта', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  'In Progress': { label: 'В работе', badge: 'bg-blue-50 text-blue-700 border-blue-200', dot: 'bg-blue-500' },
  'Completed': { label: 'Завершена', badge: 'bg-slate-50 text-slate-500 border-slate-200', dot: 'bg-slate-400' },
};


// ─── Wallet Modal ─────────────────────────────────────────────
function WalletModal({ isOpen, onClose }) {
  const { deposit } = useApp();
  const [amount, setAmount] = useState('');
  const [wallet, setWallet] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      api.getWallet().then(setWallet).catch(() => {});
    }
  }, [isOpen]);

  const handleDeposit = async (e) => {
    e.preventDefault();
    const val = parseFloat(amount);
    if (!val || val <= 0) return;
    setLoading(true);
    await deposit(val);
    const updated = await api.getWallet();
    setWallet(updated);
    setAmount('');
    setLoading(false);
  };

  const { buyPremium, currentUser } = useApp();
  const [buying, setBuying] = useState(false);

  const handleBuyPremium = async () => {
    setBuying(true);
    const res = await buyPremium();
    if (res.success) {
      const updated = await api.getWallet();
      setWallet(updated);
    }
    setBuying(false);
  };

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Мой кошелек" maxWidth="max-w-md">
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
             <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-1">Доступно</p>
             <p className="text-2xl font-black text-slate-900">{wallet?.balance.toLocaleString()} ₽</p>
          </div>
          <div className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100/50">
             <p className="text-[10px] font-black uppercase text-indigo-400 tracking-widest mb-1">В работе</p>
             <p className="text-2xl font-black text-indigo-600">{wallet?.frozenBalance.toLocaleString()} ₽</p>
          </div>
        </div>

        {currentUser?.role === 'student' && (
          <div className="p-5 bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-100 rounded-3xl relative overflow-hidden group">
            <div className="relative z-10 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-black text-amber-600 uppercase tracking-widest mb-1 items-center flex gap-1">
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
                  Premium Статус
                </p>
                {currentUser.isPremium ? (
                  <p className="text-sm font-bold text-slate-700">Активен до {new Date(currentUser.premiumUntil).toLocaleDateString()}</p>
                ) : (
                  <p className="text-sm font-bold text-slate-700">Лимит откликов: 30 / мес</p>
                )}
              </div>
              <button 
                onClick={handleBuyPremium}
                disabled={buying || (wallet?.balance < 199)} 
                className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${
                  currentUser.isPremium 
                  ? 'bg-white/50 text-slate-600 hover:bg-white' 
                  : 'bg-amber-500 text-white shadow-lg shadow-amber-200 hover:scale-105 active:scale-95'
                }`}
              >
                {buying ? '...' : currentUser.isPremium ? 'Продлить (199р)' : 'Купить (199р)'}
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleDeposit} className="flex gap-2">
          <input 
            type="number" 
            className="input-field py-2 text-sm" 
            placeholder="Сумма" 
            value={amount} 
            onChange={e => setAmount(e.target.value)}
          />
          <button type="submit" disabled={loading} className="btn-primary px-6 text-sm whitespace-nowrap">
            {loading ? '...' : '+ Пополнить'}
          </button>
        </form>

        <div className="space-y-3">
          <p className="text-xs font-black uppercase text-slate-400 tracking-widest">История транзакций</p>
          <div className="max-h-[300px] overflow-y-auto space-y-2 pr-2">
            {!wallet || wallet.transactions.length === 0 ? (
              <p className="text-center py-8 text-slate-400 text-sm">Транзакций пока нет</p>
            ) : (
              wallet.transactions.map((t, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-white border border-slate-100 rounded-xl text-sm">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-800 truncate">{t.description}</p>
                    <p className="text-[10px] text-slate-400 uppercase font-bold tracking-tighter">
                      {new Date(t.createdAt).toLocaleDateString()} • {t.type}
                    </p>
                  </div>
                  <p className={`font-black whitespace-nowrap ${t.amount > 0 ? 'text-emerald-500' : 'text-slate-900'}`}>
                    {t.amount > 0 ? '+' : ''}{t.amount.toLocaleString()} ₽
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}

// ─── Edit Profile Form ────────────────────────────────────────
function EditProfileForm({ currentUser, onSave, onCancel }) {
  const [form, setForm] = useState({
    name: currentUser.name,
    email: currentUser.email,
    expertise: currentUser.expertise || '',
    description: currentUser.description || '',
    website: currentUser.website || '',
    location: currentUser.location || '',
    institution: currentUser.institution || '',
    profileTheme: currentUser.profileTheme || 'Indigo'
  });
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(currentUser.avatarUrl || '');
  const fileInputRef = useRef(null);
  const [error, setError] = useState('');
  const { updateProfile } = useApp();

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Выберите изображение.'); return; }
    if (file.size > 2 * 1024 * 1024) { setError('Максимальный размер — 2 МБ.'); return; }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) { setError('Заполните обязательные поля.'); return; }
    const updates = { name: form.name.trim(), email: form.email.trim() };
    if (currentUser.role === 'mentor') updates.expertise = form.expertise;
    if (currentUser.role === 'company') {
      updates.description = form.description;
      updates.website = form.website;
      updates.location = form.location;
    }
    if (currentUser.role === 'student') {
      updates.institution = form.institution;
      if (currentUser.isPremium) updates.profileTheme = form.profileTheme;
    }
    const result = await updateProfile(updates, avatarFile || undefined);
    if (result.success) onSave();
    else setError(result.error || 'Ошибка обновления.');
  };

  const gradient = avatarGradient[currentUser.role] || 'from-indigo-400 to-violet-500';

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">{error}</div>}
      <div className="flex flex-col items-center gap-2">
        <button type="button" onClick={() => fileInputRef.current?.click()} className="group relative">
          {avatarPreview ? (
            <img src={avatarPreview} alt="Avatar" className="w-20 h-20 rounded-2xl object-cover shadow-lg" />
          ) : (
            <div className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-lg`}>
              <span className="text-white font-black text-3xl">{currentUser.name.charAt(0)}</span>
            </div>
          )}
          <div className="absolute inset-0 rounded-2xl bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
        </button>
        <input ref={fileInputRef} type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
        <span className="text-xs text-slate-400">Нажмите, чтобы изменить</span>
      </div>
      <div className="form-group">
        <label className="form-label">Имя / Название</label>
        <input className="input-field" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
      </div>
      <div className="form-group">
        <label className="form-label">Email</label>
        <input type="email" className="input-field" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
      </div>
      {currentUser.role === 'mentor' && (
        <div className="form-group">
          <label className="form-label">Экспертиза</label>
          <input className="input-field" value={form.expertise} onChange={e => setForm(f => ({ ...f, expertise: e.target.value }))} placeholder="Web Development" />
        </div>
      )}
      {currentUser.role === 'company' && (
        <>
          <div className="form-group">
            <label className="form-label">О компании</label>
            <textarea className="input-field h-24 resize-none" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Расскажите о вашей компании..." />
          </div>
          <div className="form-group">
            <label className="form-label">Сайт</label>
            <input className="input-field" value={form.website} onChange={e => setForm(f => ({ ...f, website: e.target.value }))} placeholder="https://example.com" />
          </div>
          <div className="form-group">
            <label className="form-label">Город</label>
            <input className="input-field" value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="Москва" />
          </div>
        </>
      )}
        <div className="form-group text-center">
            <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-3">Кастомизация профиля</p>
            <div className="flex flex-wrap justify-center gap-2">
              {[
                { id: 'Indigo', color: 'bg-indigo-600' },
                { id: 'Emerald', color: 'bg-emerald-600' },
                { id: 'Midnight', color: 'bg-slate-900' },
                { id: 'Sunset', color: 'bg-orange-500' },
                { id: 'Gold', color: 'bg-amber-500' }
              ].map(t => (
                <button
                  key={t.id}
                  type="button"
                  disabled={!currentUser.isPremium && t.id !== 'Indigo'}
                  onClick={() => setForm(f => ({ ...f, profileTheme: t.id }))}
                  className={`w-10 h-10 rounded-full border-4 transition-all ${t.color} ${form.profileTheme === t.id ? 'border-white ring-2 ring-indigo-500 scale-110' : 'border-transparent opacity-60 hover:opacity-100'} ${(!currentUser.isPremium && t.id !== 'Indigo') ? 'cursor-not-allowed grayscale' : ''}`}
                  title={t.id}
                />
              ))}
            </div>
            {!currentUser.isPremium && <p className="text-[9px] text-amber-600 font-bold mt-2 uppercase tracking-tight">Доступно только в Premium</p>}
        </div>
      )}
      <div className="flex gap-3 pt-2">
        <button type="submit" className="btn-primary flex-1">Сохранить</button>
        <button type="button" onClick={onCancel} className="btn-secondary flex-1">Отмена</button>
      </div>
    </form>
  );
}

// ─── Portfolio Section ────────────────────────────────────────
function PortfolioSection({ currentUser }) {
  const notify = useNotify();
  const [showAdd, setShowAdd] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [portfolio, setPortfolio] = useState(currentUser.portfolio || []);
  
  const [form, setForm] = useState({ title: '', description: '', url: '', role: '', technologies: '', achievements: '', reviewText: '', reviewAuthor: '' });
  const [coverFile, setCoverFile] = useState(null);
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [loading, setLoading] = useState(false);

  const [generating, setGenerating] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);

  const resetForm = () => {
    setForm({ title: '', description: '', url: '', role: '', technologies: '', achievements: '', reviewText: '', reviewAuthor: '' });
    setCoverFile(null);
    setGalleryFiles([]);
    setGenerating(false);
  };

  const handleGenerateAI = async () => {
    if (!currentUser.isPremium) return notify.error('Доступно только Premium-пользователям');
    if (!form.title.trim()) return notify.warning('Сначала введите название проекта');
    
    setGenerating(true);
    try {
      const result = await api.generatePortfolio({ title: form.title, technologies: form.technologies });
      setForm(f => ({ 
        ...f, 
        description: result.description, 
        role: result.role, 
        achievements: result.achievements 
      }));
      notify.success('ИИ успешно оформил детали проекта!');
    } catch (err) {
      notify.error('Ошибка генерации: ' + err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return notify.error('Укажите название проекта');
    setLoading(true);
    try {
      const techArray = form.technologies.split(',').map(t => t.trim()).filter(Boolean);
      const data = { ...form, technologies: JSON.stringify(techArray) };
      const item = await api.addPortfolio(data, coverFile, galleryFiles);
      setPortfolio(prev => [item, ...prev]);
      setShowAdd(false);
      resetForm();
      notify.success('Проект успешно опубликован!');
    } catch (err) {
      notify.error(err.message || 'Ошибка добавления.');
    }
    setLoading(false);
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setLoading(true);
    try {
      const techArray = form.technologies.split(',').map(t => t.trim()).filter(Boolean);
      const data = { ...form, technologies: JSON.stringify(techArray) };
      const updated = await api.updatePortfolio(editingItem.id, data, coverFile, galleryFiles);
      setPortfolio(prev => prev.map(p => p.id === editingItem.id ? updated : p));
      setEditingItem(null);
      resetForm();
      notify.success('Проект обновлён!');
    } catch (err) {
      notify.error(err.message || 'Ошибка обновления.');
    } finally {
      setLoading(false);
    }
  };

    const handleDelete = async (id) => {
      try {
        await api.deletePortfolio(id);
        setPortfolio(prev => prev.filter(p => p.id !== id));
        notify.success('Проект удалён из портфолио.');
      } catch (err) {
        notify.error(err.message || 'Ошибка удаления.');
      }
    };

    const openEdit = (item) => {
      let techs = '';
      try { techs = (item.technologies && Array.isArray(item.technologies)) ? item.technologies.join(', ') : ''; } catch(e){}
      setForm({ 
        title: item.title || '', 
        description: item.description || '', 
        url: item.link || '', 
        role: item.role || '',
        technologies: techs,
        achievements: item.achievements || '',
        reviewText: item.reviewText || '',
        reviewAuthor: item.reviewAuthor || ''
      });
      setEditingItem(item);
    };

  return (
    <div className="mt-6">
      <div className="flex items-center justify-between mb-8">
        <div>
           <h2 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
             <span className="w-3 h-3 rounded-full bg-indigo-500" /> 
             Показ работ
           </h2>
           <p className="text-slate-500 font-medium ml-6 mt-1">Оформите свои проекты так, чтобы компании захотели вас нанять.</p>
        </div>
        {!showAdd && !editingItem && (
          <button onClick={() => setShowAdd(true)} className="btn-primary text-sm px-6 py-3 shadow-lg shadow-indigo-500/20">
            Добавить кейс +
          </button>
        )}
      </div>

      {showAdd && (
        <PortfolioForm 
          onSubmit={handleAdd} 
          submitLabel="Опубликовать кейс"
          form={form}
          setForm={setForm}
          currentUser={currentUser}
          generating={generating}
          handleGenerateAI={handleGenerateAI}
          coverFile={coverFile}
          setCoverFile={setCoverFile}
          editingItem={editingItem}
          galleryFiles={galleryFiles}
          setGalleryFiles={setGalleryFiles}
          loading={loading}
          onCancel={() => { setShowAdd(false); setEditingItem(null); resetForm(); }}
        />
      )}
      {editingItem && (
        <PortfolioForm 
          onSubmit={handleEdit} 
          submitLabel="Сохранить изменения"
          form={form}
          setForm={setForm}
          currentUser={currentUser}
          generating={generating}
          handleGenerateAI={handleGenerateAI}
          coverFile={coverFile}
          setCoverFile={setCoverFile}
          editingItem={editingItem}
          galleryFiles={galleryFiles}
          setGalleryFiles={setGalleryFiles}
          loading={loading}
          onCancel={() => { setShowAdd(false); setEditingItem(null); resetForm(); }}
        />
      )}

      {!showAdd && !editingItem && (
        <>
          <div className="grid grid-cols-1 gap-6 mt-6">
            {portfolio.length === 0 ? (
              <div className="text-center py-20 bg-slate-50 rounded-[2rem] border border-dashed border-slate-200">
                <div className="w-16 h-16 bg-indigo-100 text-indigo-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                </div>
                <p className="text-lg font-black text-slate-800 mb-1">Ваше портфолио пока пусто</p>
                <p className="text-slate-500 text-sm max-w-md mx-auto">Качественно оформленный кейс увеличивает шансы на получение заказа на 75%.</p>
              </div>
            ) : (
              portfolio.map(item => {
                let techs = [];
                try {
                  if (Array.isArray(item.technologies)) techs = item.technologies;
                  else if (typeof item.technologies === 'string' && item.technologies.trim()) techs = JSON.parse(item.technologies);
                } catch (e) { techs = []; }
                const hasFooter = techs.length > 0 || item.link;
                return (
                <div key={item.id} onClick={() => setSelectedProject(item)} className="group bg-white rounded-[2rem] border border-slate-100 p-3 hover:shadow-xl transition-all duration-300 relative cursor-pointer">
                  {/* Image Cover only — full details open in modal on click */}
                  <div className="w-full aspect-[16/10] bg-slate-100 rounded-2xl overflow-hidden relative shadow-sm">
                     {item.imageUrl ? (
                       <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                     ) : (
                       <div className="w-full h-full bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center">
                          <span className="text-white font-black text-4xl opacity-20">{item.title?.charAt(0)}</span>
                       </div>
                     )}
                     <div className="absolute top-4 left-4 flex flex-col gap-1.5 items-start">
                       {item.role && (
                         <div className="bg-white px-3 py-1 rounded-lg shadow-sm border border-white/20">
                            <span className="text-[8px] font-black uppercase tracking-widest text-indigo-600">{item.role}</span>
                         </div>
                       )}
                       <div className="bg-black/40 backdrop-blur-md px-3 py-1 rounded-lg shadow-sm max-w-[200px] border border-white/10">
                          <span className="text-[9px] font-bold text-white truncate block tracking-tight">{item.title}</span>
                       </div>
                     </div>
                     <div className="absolute top-3 right-3 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={(e) => { e.stopPropagation(); openEdit(item); }} className="p-2 bg-white/90 text-slate-600 rounded-xl hover:bg-slate-900 hover:text-white transition-all shadow">
                           <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); handleDelete(item.id); }} className="p-2 bg-white/90 text-rose-500 rounded-xl hover:bg-rose-500 hover:text-white transition-all shadow">
                           <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                        </button>
                     </div>
                  </div>
                </div>
                );
              })
            )}
          </div>

          {selectedProject && <ProjectDetailsModal item={selectedProject} onClose={() => setSelectedProject(null)} />}
        </>
      )}
    </div>
  );
}

// ─── Project Details Modal ─────────────────────────────────────
function ProjectDetailsModal({ item, onClose }) {
  if (!item) return null;

  const getTechs = () => {
    try {
      if (Array.isArray(item.technologies)) return item.technologies;
      if (typeof item.technologies === 'string' && item.technologies.trim()) return JSON.parse(item.technologies);
    } catch(e) {}
    return [];
  };
  
  const techs = getTechs();
  
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-md animate-fade-in" onClick={onClose} />
      
      <div className="relative w-full max-w-4xl max-h-[92vh] bg-white rounded-[2rem] shadow-2xl overflow-hidden animate-scale-in flex flex-col">
        {/* Header with Close */}
        <button onClick={onClose} className="absolute top-4 right-4 z-10 p-2 bg-white/10 hover:bg-white/30 backdrop-blur-md rounded-full text-white transition-all">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12"/></svg>
        </button>

        <div className="overflow-y-auto scrollbar-thin flex-1">
          {/* Hero Banner - COMPACTED */}
          <div className="h-[200px] sm:h-[300px] relative shrink-0">
            {item.imageUrl ? (
              <img src={item.imageUrl} className="w-full h-full object-cover" alt={item.title} />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-indigo-600 to-violet-700 flex items-center justify-center">
                <span className="text-white font-black text-6xl opacity-20">{item.title?.charAt(0)}</span>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent opacity-70" />
            <div className="absolute bottom-6 left-8 right-8">
               <div className="flex flex-wrap gap-2 mb-2">
                 {item.role && <span className="px-3 py-1 bg-indigo-500 text-white rounded-lg text-[8px] font-black uppercase tracking-widest">{item.role}</span>}
                 {techs.slice(0,3).map((t, idx) => (
                   <span key={idx} className="px-3 py-1 bg-white/20 backdrop-blur-md text-white rounded-lg text-[8px] font-black uppercase border border-white/20">{t}</span>
                 ))}
               </div>
               <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight">{item.title}</h2>
            </div>
          </div>

          {/* Content Body - TIGHTER PADDING */}
          <div className="p-6 lg:p-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              <div>
                <h3 className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-3">
                  <span className="w-8 h-px bg-slate-200" /> О проекте
                </h3>
                <p className="text-base text-slate-600 leading-relaxed font-medium whitespace-pre-wrap">
                  {item.description || 'Клиент не предоставил подробное описание проекта.'}
                </p>
              </div>

              {item.achievements && (
                <div className="p-6 bg-indigo-50/50 rounded-2xl border border-indigo-100 flex gap-5 items-start relative overflow-hidden group">
                  <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-md shrink-0">
                    <span className="text-xl">⚡</span>
                  </div>
                  <div>
                    <h4 className="text-[8px] font-black text-indigo-600 uppercase tracking-widest mb-1">Результат</h4>
                    <p className="text-base text-slate-800 font-bold leading-snug">{item.achievements}</p>
                  </div>
                </div>
              )}

              {item.reviewText && (
                <div className="p-8 bg-slate-900 rounded-3xl shadow-lg relative overflow-hidden">
                   <div className="absolute top-0 right-0 p-6 opacity-5">
                      <svg className="w-16 h-16 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M14.017 21L14.017 18C14.017 16.8954 14.9124 16 16.017 16H19.017C19.5693 16 20.017 15.5523 20.017 15V9C20.017 8.44772 19.5693 8 19.017 8H16.017C15.4647 8 15.017 8.44772 15.017 9V12C15.017 12.5523 14.5693 13 14.017 13H12.017V21H14.017ZM6.017 21L6.017 18C6.017 16.8954 6.91243 16 8.017 16H11.017C11.5693 16 12.017 15.5523 12.017 15V9C12.017 8.44772 11.5693 8 11.017 8H8.017C7.46472 8 7.017 8.44772 7.017 9V12C7.017 12.5523 6.56929 13 6.017 13H4.017V21H6.017Z" /></svg>
                   </div>
                   <div className="relative z-10">
                      <p className="text-lg text-white font-medium italic mb-6 leading-relaxed">"{item.reviewText}"</p>
                      <div className="flex items-center gap-3">
                         <div className="w-10 h-10 bg-indigo-500 rounded-full flex items-center justify-center text-white text-xs font-black">
                            {item.reviewAuthor?.charAt(0) || 'K'}
                         </div>
                         <div>
                            <p className="text-white font-bold text-[11px] uppercase tracking-wider">{item.reviewAuthor || 'Заказчик'}</p>
                            <p className="text-indigo-400 text-[9px] font-black uppercase tracking-tighter">Рекомендация</p>
                         </div>
                      </div>
                   </div>
                </div>
              )}

              {/* Gallery - COMPACTED */}
              {item.galleryUrls && item.galleryUrls.length > 0 && (
                <div>
                  <h3 className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-3">
                    <span className="w-8 h-px bg-slate-200" /> Визуализация
                  </h3>
                  <div className="columns-1 sm:columns-2 gap-4 space-y-4">
                    {item.galleryUrls.map((url, i) => (
                      <div key={i} className="rounded-2xl overflow-hidden border border-slate-100 shadow-sm">
                        <img src={url} className="w-full h-auto object-cover" alt={`Gallery ${i}`} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Sidebar info - COMPACTED */}
            <div className="space-y-8">
               {techs.length > 0 && (
                 <div>
                    <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-4 underline decoration-indigo-500 underline-offset-4 decoration-2">Технологии</h4>
                    <div className="flex flex-wrap gap-1.5">
                       {techs.map((t, i) => (
                         <span key={i} className="px-3 py-1.5 bg-slate-50 text-slate-700 rounded-lg text-[9px] font-bold uppercase border border-slate-100 tracking-tight">{t}</span>
                       ))}
                    </div>
                 </div>
               )}

               {item.link && (
                 <div className="pt-4 border-t border-slate-100">
                    <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-4 text-center">Проект в сети</h4>
                    <a href={item.link} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 w-full py-4 bg-slate-900 text-white rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-indigo-600 transition-all shadow-lg active:scale-95 group">
                      Live Preview
                      <svg className="w-3.5 h-3.5 transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
                    </a>
                 </div>
               )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


// ─── Task Form (Fullscreen Modal) ─────────────────────────────
function TaskFormModal({ isOpen, onClose, initial, onSubmit, submitLabel }) {
  const [form, setForm] = useState({
    title: initial?.title || '',
    description: initial?.description || '',
    categoryId: initial?.categoryId || '',
    difficultyId: initial?.difficultyId || '',
    deadline: initial?.deadline || '',
    budget: initial?.budget || '',
  });
  const [categories, setCategories] = useState([]);
  const [difficulties, setDifficulties] = useState([]);
  const [aiSuggestion, setAiSuggestion] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState('');
  const [files, setFiles] = useState([]);
  const debounceRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      api.getCategories().then(data => setCategories(data.flat || data)).catch(() => {});
      api.getDifficulties().then(setDifficulties).catch(() => {});
      setForm({
        title: initial?.title || '',
        description: initial?.description || '',
        categoryId: initial?.categoryId || '',
        difficultyId: initial?.difficultyId || '',
        deadline: initial?.deadline ? new Date(initial.deadline).toISOString().split('T')[0] : '',
        budget: initial?.budget || '',
      });
      setAiSuggestion(null);
      setError('');
    }
  }, [isOpen, initial]);

  const triggerAiSuggest = (title, description, budget, deadline) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (title.trim().length < 5 || description.trim().length < 20) {
      setForm(prev => ({ ...prev, difficultyId: '' }));
      return;
    }
    
    // Сбрасываем текущую сложность, чтобы визуально было видно начало анализа
    setForm(prev => ({ ...prev, difficultyId: '' }));

    debounceRef.current = setTimeout(async () => {
      setAiLoading(true);
      try {
        const result = await api.suggestDifficulty(title, description, budget, deadline);
        setForm(prev => ({ ...prev, difficultyId: String(result.difficultyId) }));
      } catch (err) {
        console.error('AI Suggestion UI Error:', err);
      } finally {
        setAiLoading(false);
      }
    }, 2000);
  };

  const handleChange = (field, value) => {
    const updated = { ...form, [field]: value };
    setForm(updated);
    triggerAiSuggest(updated.title, updated.description, updated.budget, updated.deadline);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) { setError('Заполните название и описание.'); return; }
    if (!form.difficultyId) { setError('Дождитесь автоматического определения сложности задачи.'); return; }
    onSubmit({
      title: form.title,
      description: form.description,
      categoryId: form.categoryId ? parseInt(form.categoryId) : null,
      difficultyId: form.difficultyId ? parseInt(form.difficultyId) : null,
      deadline: form.deadline || null,
      budget: form.budget ? parseFloat(form.budget) : null,
    }, files);
  };

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);
    setFiles(prev => [...prev, ...selectedFiles]);
  };

  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div
        className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col animate-scale-in"
        onClick={e => e.stopPropagation()}
      >
        <div className="bg-white px-8 py-5 border-b border-slate-100 rounded-t-3xl flex items-center justify-between shrink-0 z-10">
          <div>
            <h2 className="text-xl font-bold text-slate-800">{initial ? 'Редактировать задачу' : 'Новая задача'}</h2>
            <p className="text-sm text-slate-400 mt-0.5">Заполните информацию о задаче</p>
          </div>
          <button type="button" onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
            <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-5 overflow-y-auto">
          {error && <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">{error}</div>}

          <div className="form-group">
            <label className="form-label">Название задачи</label>
            <input className="input-field" placeholder="Например: Разработка лендинга для стартапа" value={form.title} onChange={e => handleChange('title', e.target.value)} autoFocus required />
          </div>

          <div className="form-group">
            <label className="form-label">Описание</label>
            <textarea className="input-field h-36 resize-none" placeholder="Опишите задачу подробно: что нужно сделать, какие навыки нужны, сроки..." value={form.description} onChange={e => handleChange('description', e.target.value)} required />
            <p className="text-xs text-slate-400 mt-1.5">Чем подробнее описание, тем лучше отклики</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label className="form-label">Категория</label>
              <select className="input-field" value={form.categoryId} onChange={e => handleChange('categoryId', e.target.value)}>
                <option value="">— выберите —</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label flex items-center gap-2">
                Сложность (Автоопределение ИИ)
                {aiLoading && (
                  <span className="text-[10px] text-indigo-400 font-normal animate-pulse">Анализируем...</span>
                )}
              </label>
              <div className="input-field bg-slate-50 text-slate-500 cursor-not-allowed flex items-center">
                {form.difficultyId && difficulties.length > 0
                  ? difficulties.find(d => String(d.id) === String(form.difficultyId))?.name || '—'
                  : 'Заполните название и описание'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label className="form-label">Дедлайн</label>
              <input type="date" className="input-field" value={form.deadline} onChange={e => handleChange('deadline', e.target.value)} min={new Date().toISOString().split('T')[0]} />
            </div>
            <div className="form-group">
              <label className="form-label">Бюджет (₽)</label>
              <input type="number" className="input-field" value={form.budget} onChange={e => handleChange('budget', e.target.value)} placeholder="5000" min="0" step="100" />
            </div>
          </div>

          <div className="form-group pt-2">
            <label className="form-label">Прикрепить файлы (ТЗ, макеты, изображения)</label>
            <div 
              className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-slate-200 border-dashed rounded-2xl hover:border-indigo-400 transition-colors cursor-pointer bg-slate-50/50"
              onClick={() => document.getElementById('task-files').click()}
            >
              <div className="space-y-1 text-center font-sans">
                <svg className="mx-auto h-10 w-10 text-slate-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                  <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <div className="flex text-sm text-slate-600 justify-center">
                  <span className="font-semibold text-indigo-600">Загрузить файлы</span>
                  <p className="pl-1">или перетащите</p>
                </div>
                <p className="text-[10px] text-slate-400">PDF, DOCX, ZIP, PNG, JPG до 10 МБ</p>
              </div>
            </div>
            <input id="task-files" type="file" multiple className="hidden" onChange={handleFileChange} />
            
            {files.length > 0 && (
              <div className="mt-4 space-y-2">
                {files.map((file, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-white border border-slate-100 rounded-xl shadow-sm group">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                        </svg>
                      </div>
                      <div className="overflow-hidden">
                        <p className="text-sm font-medium text-slate-700 truncate max-w-[200px]">{file.name}</p>
                        <p className="text-[10px] text-slate-400">{(file.size / 1024).toFixed(1)} KB</p>
                      </div>
                    </div>
                    <button type="button" onClick={() => removeFile(idx)} className="p-2 text-slate-300 hover:text-red-500 transition-colors">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

            {/* Customer Review */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className="block text-sm font-black text-slate-700 uppercase tracking-widest mb-2 flex items-center gap-2">
                   Отзыв заказчика
                   <span className="text-[8px] font-black bg-indigo-100 text-indigo-600 px-2 py-0.5 rounded-full uppercase tracking-normal">Опционально</span>
                </label>
                <textarea
                  value={form.reviewText}
                  onChange={e => setForm({ ...form, reviewText: e.target.value })}
                  className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all outline-none resize-none font-medium text-slate-600 italic"
                  rows="3"
                  placeholder="«Работой очень доволен, всё сделано в срок и на высшем уровне...»"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-black text-slate-700 uppercase tracking-widest mb-2">Автор отзыва (Имя, Должность)</label>
                <input
                  type="text"
                  value={form.reviewAuthor}
                  onChange={e => setForm({ ...form, reviewAuthor: e.target.value })}
                  className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all outline-none font-bold text-slate-700"
                  placeholder="Иван Иванов, СЕО ресторанной сети"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-6 border-t border-slate-100">
            <button type="submit" className="btn-primary flex-1">{submitLabel}</button>
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Отмена</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Applicants Modal with Assign ────────────────────────────
function ApplicantsModal({ task, users, isOpen, onClose, onViewStudent, onAssign, onMessage }) {
  useEffect(() => {
    if (isOpen && task?.id) {
      api.markApplicationsViewed(task.id).catch(() => {});
    }
  }, [isOpen, task?.id]);
  const [expanded, setExpanded] = useState(null);
  const [assigning, setAssigning] = useState(null);
  const [selectedMentor, setSelectedMentor] = useState('');
  const [mentorShare, setMentorShare] = useState(20);
  
  const mentors = users.filter(u => u.role === 'mentor');

  const applicantIds = getApplicantIds(task);
  const applicants = applicantIds.map(id => {
    const user = users.find(u => u.id === id);
    const entry = getApplicantEntry(task, id);
    return user ? { user, entry } : null;
  }).filter(Boolean);

  const isOpen_ = task?.status === 'Open';
  const assignedTo = task?.assignedTo;

  const handleAssign = async (studentId) => {
    setAssigning(studentId);
    await onAssign(task.id, studentId, selectedMentor || null, selectedMentor ? mentorShare : 0);
    setAssigning(null);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Отклики: "${task?.title}"`} maxWidth="max-w-xl">
      {applicants.length === 0 ? (
        <div className="text-center py-8">
          <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-slate-100 flex items-center justify-center">
            <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <p className="text-slate-500 font-medium">Откликов пока нет</p>
          <p className="text-slate-400 text-sm mt-1">Когда студенты откликнутся, они появятся здесь</p>
        </div>
      ) : (
        <div className="space-y-3">
          {applicants.map(({ user, entry }) => {
            const isAssigned = assignedTo === user.id;
            return (
              <div key={user.id} className={`border rounded-2xl overflow-hidden transition-colors ${isAssigned ? 'border-emerald-200 bg-emerald-50/50' : 'border-slate-100'}`}>
                <div className="p-4 flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-400 to-violet-500 flex items-center justify-center flex-shrink-0">
                        <span className="text-white font-bold">{user.name.charAt(0)}</span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-slate-800 truncate">{user.name}</p>
                          {isAssigned && (
                            <span className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-bold uppercase">Исполнитель</span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400">{user.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {(entry?.aboutMe || entry?.approach) && (
                        <button onClick={() => setExpanded(expanded === user.id ? null : user.id)} className="btn-ghost text-xs px-3 py-1.5 text-indigo-600">
                          {expanded === user.id ? 'Скрыть' : 'Заявка'}
                        </button>
                      )}
                      <button onClick={() => { onViewStudent(user.id); onClose(); }} className="btn-ghost text-xs px-3 py-1.5">Профиль</button>
                      <button onClick={() => onMessage(user.id)} className="btn-ghost text-xs px-3 py-1.5 text-indigo-600 border border-indigo-100 rounded-xl hover:bg-indigo-50">
                        Написать
                      </button>
                      {isOpen_ && !isAssigned && (
                        <button onClick={() => handleAssign(user.id)} disabled={assigning === user.id} className="btn-primary text-xs px-4 py-1.5">
                          {assigning === user.id ? 'Назначаю...' : 'Назначить'}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Mentor Selection (only if assigning) */}
                  {isOpen_ && !isAssigned && (
                    <div className="p-4 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                       <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-3">Сопровождение ментора (опционально)</p>
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="form-group">
                             <select 
                                className="input-field py-1.5 text-xs" 
                                value={selectedMentor} 
                                onChange={e => setSelectedMentor(e.target.value)}
                             >
                                <option value="">Без ментора</option>
                                {mentors.map(m => (
                                  <option key={m.id} value={m.id}>{m.name} ({m.expertise || 'Общая'})</option>
                                ))}
                             </select>
                          </div>
                          {selectedMentor && (
                            <div className="flex items-center gap-3">
                               <input 
                                  type="range" 
                                  min="5" max="50" step="5"
                                  className="flex-1"
                                  value={mentorShare}
                                  onChange={e => setMentorShare(parseInt(e.target.value))}
                               />
                               <span className="text-xs font-bold text-indigo-600 w-12">{mentorShare}% доли</span>
                            </div>
                          )}
                       </div>
                    </div>
                  )}

                  {expanded === user.id && (entry?.aboutMe || entry?.approach) && (
                    <div className="space-y-3 border-t border-slate-100 pt-3">
                      {entry.aboutMe && (
                        <div>
                          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">О себе</p>
                          <p className="text-sm text-slate-700 leading-relaxed">{entry.aboutMe}</p>
                        </div>
                      )}
                      {entry.approach && (
                        <div>
                          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Подход к задаче</p>
                          <p className="text-sm text-slate-700 leading-relaxed">{entry.approach}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Modal>
  );
}

// ─── Review Modal ─────────────────────────────────────────────
function ReviewModal({ isOpen, onClose, task, targetId, onSubmit }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    await onSubmit({ taskId: task.id, targetId, rating, comment });
    setLoading(false);
    setRating(5);
    setComment('');
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Оставить отзыв" maxWidth="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="text-center">
          <p className="text-sm text-slate-500 mb-3">Оцените работу по задаче «{task?.title}»</p>
          <div className="flex justify-center">
            <StarRating value={rating} onChange={setRating} />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label text-xs">Комментарий</label>
          <textarea className="input-field h-24 resize-none text-sm" value={comment} onChange={e => setComment(e.target.value)} placeholder="Поделитесь впечатлениями..." />
        </div>
        <div className="flex gap-3">
          <button type="submit" disabled={loading} className="btn-primary flex-1 text-sm">{loading ? 'Отправка...' : 'Отправить отзыв'}</button>
          <button type="button" onClick={onClose} className="btn-secondary flex-1 text-sm">Отмена</button>
        </div>
      </form>
    </Modal>
  );
}

// ─── Main Profile Page ────────────────────────────────────────
// ─── My Applications (Student) ────────────────────────────────
function MyApplicationsSection() {
  const navigate = useNavigate();
  const [apps, setApps] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    api.getMyApplications()
      .then(data => { if (mounted) setApps(data); })
      .catch(err => { if (mounted) setError(err.message); });
    return () => { mounted = false; };
  }, []);

  const statusFor = (a) => {
    if (a.isAssignedToMe) return { label: 'Принят — вы назначены', tone: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
    if (a.isRejected) return { label: 'Отклонён (назначен другой)', tone: 'bg-rose-50 text-rose-700 border-rose-200' };
    if (a.companyReplied) return { label: 'Заказчик ответил', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    if (a.viewedAt) return { label: 'Просмотрен', tone: 'bg-amber-50 text-amber-700 border-amber-200' };
    return { label: 'Не просмотрен', tone: 'bg-slate-50 text-slate-600 border-slate-200' };
  };

  return (
    <div className="card p-6 mt-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-slate-800">Мои отклики</h2>
        {apps && <span className="text-sm text-slate-400 font-medium">{apps.length} всего</span>}
      </div>

      {error && <p className="text-sm text-rose-600">Ошибка загрузки: {error}</p>}
      {!apps && !error && <p className="text-sm text-slate-400">Загрузка…</p>}
      {apps && apps.length === 0 && (
        <p className="text-sm text-slate-500">Вы ещё не откликались на задачи.</p>
      )}

      {apps && apps.length > 0 && (
        <div className="flex flex-col gap-3">
          {apps.map(a => {
            const s = statusFor(a);
            const isOpen = expandedId === a.applicationId;
            return (
              <div key={a.applicationId} className="border border-slate-200 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : a.applicationId)}
                  className="w-full text-left px-4 py-3 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-slate-800 truncate">{a.taskTitle}</span>
                      {a.categoryName && (
                        <span className="text-xs px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                          {a.categoryName}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {a.companyName} · {new Date(a.appliedAt).toLocaleString('ru')}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className={`text-xs font-medium px-2.5 py-1 rounded-lg border ${s.tone}`}>
                      {s.label}
                    </span>
                    <svg className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 pt-1 bg-slate-50/50 border-t border-slate-100">
                    <div className="flex gap-6 text-xs text-slate-500 mb-3 flex-wrap">
                      {a.budget && <span>💰 Бюджет: <b>{a.budget.toLocaleString('ru')} ₽</b></span>}
                      {a.deadline && <span>📅 До: <b>{new Date(a.deadline).toLocaleDateString('ru')}</b></span>}
                      {a.difficultyName && <span>⚡ Сложность: <b>{a.difficultyName}</b></span>}
                      <span>👁 {a.viewedAt ? `Просмотрен ${new Date(a.viewedAt).toLocaleString('ru')}` : 'Пока не просмотрен заказчиком'}</span>
                    </div>

                    {a.aboutMe && (
                      <div className="mb-3">
                        <div className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-1">О себе</div>
                        <div className="text-sm text-slate-700 whitespace-pre-wrap">{a.aboutMe}</div>
                      </div>
                    )}
                    {a.approach && (
                      <div className="mb-3">
                        <div className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-1">Подход</div>
                        <div className="text-sm text-slate-700 whitespace-pre-wrap">{a.approach}</div>
                      </div>
                    )}

                    <div className="flex gap-2 pt-2">
                      <button
                        onClick={() => navigate(`/task/${a.taskId}`)}
                        className="btn-secondary text-xs px-3 py-1.5"
                      >
                        Открыть задачу
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function Profile() {
  const { currentUser, tasks, users, publishTask, updateTask, deleteTask, assignTask, completeTask } = useApp();
  const notify = useNotify();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deletingTaskId, setDeletingTaskId] = useState(null);
  const [applicantsTask, setApplicantsTask] = useState(null);
  const [completingTaskId, setCompletingTaskId] = useState(null);
  const [reviewTask, setReviewTask] = useState(null);
  const [reviewTargetId, setReviewTargetId] = useState(null);
  const [showWallet, setShowWallet] = useState(false);

  const { findOrCreateChatByTask } = useApp();

  if (!currentUser) return null;

  // Role-specific tasks
  let myTasks = [];
  let tasksTitle = '';
  if (currentUser.role === 'company') {
    myTasks = tasks.filter(t => t.companyId === currentUser.id);
    tasksTitle = 'Опубликованные задачи';
  } else if (currentUser.role === 'student') {
    // Only tasks actually taken into work (assigned to me)
    myTasks = tasks.filter(t => t.assignedTo === currentUser.id);
    tasksTitle = 'Мои задачи';
  } else if (currentUser.role === 'mentor') {
    myTasks = tasks.filter(t => t.applicants?.length > 0);
    tasksTitle = 'Задачи с откликами';
  }

  const handlePublish = async (data, files) => {
    const result = await publishTask(data, files);
    if (result.success) {
      setShowPublishModal(false);
      notify.success('Задача успешно опубликована!');
    } else {
      notify.error(result.error || 'Ошибка публикации.');
    }
  };

  const handleEditTask = async (data, files) => {
    const result = await updateTask(editingTask.id, data, files);
    if (result.success) {
      setEditingTask(null);
      notify.success('Задача обновлена!');
    } else {
      notify.error(result.error || 'Ошибка обновления.');
    }
  };

  const handleDeleteTask = async () => {
    const result = await deleteTask(deletingTaskId);
    setDeletingTaskId(null);
    if (result.success) notify.success('Задача удалена.');
    else notify.error(result.error || 'Ошибка удаления.');
  };

  const handleAssign = async (taskId, studentId, mentorId, mentorSharePct) => {
    const result = await assignTask(taskId, studentId, mentorId, mentorSharePct);
    if (result.success) {
      setApplicantsTask(null);
      notify.success('Исполнитель назначен! Задача переведена в работу.');
    } else {
      notify.error(result.error || 'Ошибка назначения.');
    }
  };

  const handleMessageCandidate = async (studentId) => {
    const tid = Number(applicantsTask?.id);
    const sid = Number(studentId);
    
    if (!tid || !sid || isNaN(tid) || isNaN(sid)) {
      console.warn('[PROFILE] Missing or invalid IDs for chat:', { tid, sid, studentId, task: applicantsTask });
      return notify.error('Некорректные данные участника или задачи.');
    }
    
    const chat = await findOrCreateChatByTask(tid, sid);
    if (chat) navigate('/messenger', { state: { chatId: chat.id } });
    else notify.error('Не удалось создать чат.');
  };

  const handleComplete = async (taskId) => {
    setCompletingTaskId(taskId);
    const result = await completeTask(taskId);
    setCompletingTaskId(null);
    if (result.success) {
      notify.success(`Задача завершена! Студент получил +${result.xpAwarded} XP.`);
    } else {
      notify.error(result.error || 'Ошибка завершения.');
    }
  };

  const handleReview = async (data) => {
    try {
      await api.createReview(data);
      notify.success('Отзыв отправлен!');
      setReviewTask(null);
      setReviewTargetId(null);
    } catch (err) {
      notify.error(err.message || 'Ошибка отправки отзыва.');
    }
  };

  const openReview = (task) => {
    if (currentUser.role === 'company') {
      setReviewTask(task);
      setReviewTargetId(task.assignedTo);
    } else if (currentUser.role === 'student') {
      setReviewTask(task);
      setReviewTargetId(task.companyId);
    }
  };

  const level = currentUser.role === 'student'
    ? calculateStudentLevel(currentUser.experience || 0)
    : null;

  const gradient = avatarGradient[currentUser.role] || 'from-indigo-400 to-violet-500';

  return (
    <div className="page-container py-8">
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left: Profile card */}
        <div className="lg:col-span-1">
          <div className="card p-6 mb-5">
            {editing ? (
              <EditProfileForm
                currentUser={currentUser}
                onSave={() => { setEditing(false); notify.success('Профиль обновлён!'); }}
                onCancel={() => setEditing(false)}
              />
            ) : (
              <div>
                <div className="text-center mb-5">
                  {currentUser.avatarUrl ? (
                    <img src={currentUser.avatarUrl} alt={currentUser.name} className="w-20 h-20 mx-auto rounded-2xl object-cover shadow-lg mb-3" />
                  ) : (
                    <div className={`w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-lg mb-3`}>
                      <span className="text-white font-black text-3xl">{currentUser.name.charAt(0)}</span>
                    </div>
                  )}
                  <h2 className="text-xl font-bold text-slate-800">{currentUser.name}</h2>
                  <span className="badge badge-role mt-2">{getRoleName(currentUser.role)}</span>
                  {level && (
                    <div className="mt-2">
                      <span className="badge bg-violet-50 text-violet-700 border border-violet-100">{level}</span>
                    </div>
                  )}
                </div>

                {/* Wallet Info */}
                <div className="mb-6 p-4 bg-slate-900 rounded-[2rem] text-white shadow-xl relative overflow-hidden group">
                   <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full -mr-16 -mt-16 blur-2xl group-hover:bg-indigo-500/20 transition-colors" />
                   <div className="relative z-10">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Личный баланс</span>
                        <svg className="w-4 h-4 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg>
                      </div>
                      <div className="flex items-end gap-1">
                        <span className="text-3xl font-black">{currentUser.balance?.toLocaleString() || 0}</span>
                        <span className="text-sm font-bold text-slate-400 mb-1">₽</span>
                      </div>
                      {(currentUser.frozenBalance || 0) > 0 && (
                        <p className="text-[10px] text-slate-400 mt-2 font-bold uppercase tracking-tighter">
                          Заморожено в задачах: {currentUser.frozenBalance.toLocaleString()} ₽
                        </p>
                      )}
                      <button onClick={() => setShowWallet(true)} className="w-full mt-4 py-2 bg-white/10 hover:bg-white/20 rounded-xl text-xs font-bold transition-colors">
                        Управление финансами
                      </button>
                   </div>
                </div>

                {currentUser.role === 'company' && currentUser.description && (
                  <div className="mb-4 p-3 bg-slate-50 rounded-xl">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">О компании</p>
                    <p className="text-sm text-slate-700 leading-relaxed">{currentUser.description}</p>
                  </div>
                )}

                <div className="space-y-3 text-sm">
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                    <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    <span className="text-slate-600 truncate">{currentUser.email}</span>
                  </div>
                  {currentUser.role === 'student' && currentUser.institution && (
                    <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                      <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                      </svg>
                      <span className="text-slate-600 truncate">{currentUser.institution}</span>
                    </div>
                  )}
                  {currentUser.expertise && (
                    <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                      <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                      </svg>
                      <span className="text-slate-600">{currentUser.expertise}</span>
                    </div>
                  )}
                  {currentUser.role === 'company' && currentUser.website && (
                    <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                      <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                      </svg>
                      <a href={currentUser.website.startsWith('http') ? currentUser.website : `https://${currentUser.website}`} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline truncate">
                        {currentUser.website}
                      </a>
                    </div>
                  )}
                  {currentUser.role === 'company' && currentUser.location && (
                    <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                      <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <span className="text-slate-600">{currentUser.location}</span>
                    </div>
                  )}
                  {currentUser.role === 'student' && (
                    <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                      <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                      <span className="text-slate-600">{currentUser.experience || 0} XP</span>
                    </div>
                  )}
                </div>

                <button onClick={() => setEditing(true)} className="btn-secondary w-full mt-4 text-sm">
                  Редактировать профиль
                </button>
              </div>
            )}
          </div>

          {/* Premium Status / Upgrade Card (Students Only) */}
          {currentUser.role === 'student' && (
            currentUser.isPremium ? (
                <div className="card p-5 mb-5 bg-gradient-to-br from-amber-500 to-orange-600 border-0 shadow-xl relative overflow-hidden group">
                  <div className="absolute -right-4 -top-4 w-24 h-24 bg-white/20 rounded-full blur-2xl animate-pulse" />
                  <div className="relative z-10 flex items-center gap-4">
                    <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center text-white text-2xl shadow-inner">
                      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-white uppercase tracking-tight">Premium статус</h3>
                      <p className="text-[10px] font-bold text-amber-100 uppercase mt-0.5">Активен до {new Date(currentUser.premiumUntil).toLocaleDateString()}</p>
                    </div>
                    <button onClick={() => setShowWallet(true)} className="ml-auto w-8 h-8 flex items-center justify-center bg-white/20 hover:bg-white/30 rounded-lg text-white transition-colors">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4"/></svg>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="card p-6 mb-5 bg-[#0B0F1A] border border-white/5 shadow-2xl relative overflow-hidden group cursor-pointer hover:shadow-indigo-500/10 transition-all duration-500" onClick={() => setShowWallet(true)}>
                  <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/10 rounded-full -mr-24 -mt-24 blur-3xl group-hover:bg-indigo-500/20 transition-all duration-700" />
                  <div className="absolute bottom-0 left-0 w-32 h-32 bg-amber-500/5 rounded-full -ml-16 -mb-16 blur-2xl" />
                  
                  <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-5">
                      <div className="p-2.5 bg-gradient-to-br from-amber-400 via-amber-500 to-orange-600 rounded-xl shadow-[0_10px_30px_rgba(245,158,11,0.2)] animate-float">
                        <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
                      </div>
                      <div>
                        <h3 className="text-base font-black text-white tracking-tight uppercase tracking-widest leading-none">ProStart <span className="text-amber-400 text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-amber-500">Premium</span></h3>
                        <p className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] mt-1.5">Elite Level Access</p>
                      </div>
                    </div>
  
                    <div className="space-y-4 mb-6">
                      {[
                        { 
                          icon: <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>,
                          text: '100 откликов в месяц', sub: 'Карьерный буст х3' 
                        },
                        { 
                          icon: <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-7.714 2.143L11 21l-2.286-6.857L1 12l7.714-2.143L11 3z" /></svg>,
                          text: 'ИИ-Помощник', sub: 'Авто-оформление' 
                        },
                        { 
                          icon: <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>,
                          text: 'Топ-приоритет', sub: 'Выше конкурентов' 
                        }
                      ].map((b, i) => (
                        <div key={i} className="flex gap-3 items-start group/item">
                          <div className="w-7 h-7 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-amber-500 shrink-0 mt-0.5 group-hover/item:bg-white/10 transition-colors">
                            {b.icon}
                          </div>
                          <div>
                             <p className="text-[11px] font-black text-slate-100 leading-none">{b.text}</p>
                             <p className="text-[9px] font-bold text-slate-500 mt-1 uppercase tracking-tighter">{b.sub}</p>
                          </div>
                        </div>
                      ))}
                    </div>
  
                    <button className="relative w-full py-4 bg-gradient-to-r from-amber-400 to-orange-600 text-slate-900 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-lg shadow-amber-500/10 active:scale-95 transition-all flex items-center justify-center gap-2 overflow-hidden after:content-[''] after:absolute after:top-0 after:-left-full after:w-full after:h-full after:bg-gradient-to-r after:from-transparent after:via-white/20 after:to-transparent after:skew-x-[-20deg] hover:after:left-full after:transition-all after:duration-1000">
                      АКТИВИРОВАТЬ
                    </button>
                  </div>
                </div>
              )
          )}

          {/* Portfolio for students */}
          {currentUser.role === 'student' && <PortfolioSection currentUser={currentUser} />}

          {/* Reviews */}
          <ReviewsSection userId={currentUser.id} />
        </div>

        {/* Right: Tasks */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-xl font-bold text-slate-800">{tasksTitle}</h2>
              <p className="text-sm text-slate-400 mt-0.5">{myTasks.length} {myTasks.length === 1 ? 'задача' : 'задач'}</p>
            </div>
            {currentUser.role === 'company' && (
              <button onClick={() => setShowPublishModal(true)} className="btn-primary text-sm">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Новая задача
              </button>
            )}
          </div>

          {myTasks.length === 0 ? (
            <div className="card p-10 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-100 flex items-center justify-center">
                <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <h3 className="font-semibold text-slate-600 mb-1">Нет задач для отображения</h3>
              {currentUser.role === 'student' && (
                <p className="text-sm text-slate-400">Откликнитесь на задачи в <button onClick={() => navigate('/catalog')} className="text-indigo-600 hover:underline font-medium">бирже задач</button></p>
              )}
              {currentUser.role === 'company' && (
                <p className="text-sm text-slate-400">
                  <button onClick={() => setShowPublishModal(true)} className="text-indigo-600 hover:underline font-medium">Опубликуйте первую задачу</button>
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {myTasks.map(task => {
                const sc = statusConfig[task.status] || statusConfig['Open'];
                const isCompanyOwner = currentUser.role === 'company' && task.companyId === currentUser.id;
                const isAssignedStudent = currentUser.role === 'student' && task.assignedTo === currentUser.id;
                return (
                  <div key={task.id} className="card p-5 hover:shadow-md transition-all duration-200">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap mb-1.5">
                          <h3
                            className="font-semibold text-slate-800 hover:text-indigo-600 cursor-pointer transition-colors truncate"
                            onClick={() => navigate(`/task/${task.id}`)}
                          >
                            {task.title}
                          </h3>
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${sc.badge}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                            {sc.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-400 flex-wrap">
                          {task.categoryName && <span className="bg-slate-100 px-2 py-0.5 rounded-lg">{task.categoryName}</span>}
                          {task.difficultyName && <span className="bg-slate-100 px-2 py-0.5 rounded-lg">{task.difficultyName}</span>}
                          {task.budget && <span className="bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded-lg font-semibold">{task.budget.toLocaleString('ru')} ₽</span>}
                          {task.deadline && <span className="bg-amber-50 text-amber-600 px-2 py-0.5 rounded-lg">до {new Date(task.deadline).toLocaleDateString('ru')}</span>}
                          {task.companyName && currentUser.role !== 'company' && (
                            <span>{task.companyName}</span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 flex-wrap">
                        {isCompanyOwner && (
                          <>
                            <button
                              onClick={() => setApplicantsTask(task)}
                              className="btn-secondary text-xs px-3 py-1.5 relative"
                            >
                              Отклики
                              {(task.status === 'Open' && task.applicants?.length > 0) && (
                                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-indigo-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                                  {task.applicants.length}
                                </span>
                              )}
                            </button>

                            {task.status === 'In Progress' && (
                              <button
                                onClick={() => handleComplete(task.id)}
                                disabled={completingTaskId === task.id}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-all disabled:opacity-50"
                              >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                                {completingTaskId === task.id ? 'Завершаю...' : 'Завершить'}
                              </button>
                            )}

                            {task.status === 'Completed' && task.assignedTo && (
                              <button onClick={() => openReview(task)} className="btn-ghost text-xs px-3 py-1.5 text-amber-600">
                                ⭐ Отзыв
                              </button>
                            )}

                            <button
                              onClick={() => setEditingTask(task)}
                              className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                              title="Редактировать"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>
                            <button
                              onClick={() => setDeletingTaskId(task.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                              title="Удалить"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </>
                        )}
                        {isAssignedStudent && task.status === 'Completed' && (
                          <button onClick={() => openReview(task)} className="btn-ghost text-xs px-3 py-1.5 text-amber-600">
                            ⭐ Оставить отзыв
                          </button>
                        )}
                        {currentUser.role === 'mentor' && (
                          <span className="text-sm font-medium text-indigo-600">
                            {task.applicants?.length || 0} откликов
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {currentUser.role === 'student' && <MyApplicationsSection />}
        </div>
      </div>

      {/* Publish / Edit Task Modal */}
      <TaskFormModal
        isOpen={showPublishModal}
        onClose={() => setShowPublishModal(false)}
        onSubmit={handlePublish}
        submitLabel="Опубликовать"
      />
      <TaskFormModal
        isOpen={!!editingTask}
        onClose={() => setEditingTask(null)}
        initial={editingTask}
        onSubmit={handleEditTask}
        submitLabel="Сохранить"
      />

      {/* Applicants modal */}
      <ApplicantsModal
        task={applicantsTask}
        users={users}
        isOpen={!!applicantsTask}
        onClose={() => setApplicantsTask(null)}
        onViewStudent={(id) => navigate(`/student/${id}`)}
        onAssign={handleAssign}
        onMessage={handleMessageCandidate}
      />

      {/* Review modal */}
      <ReviewModal
        isOpen={!!reviewTask}
        onClose={() => { setReviewTask(null); setReviewTargetId(null); }}
        task={reviewTask}
        targetId={reviewTargetId}
        onSubmit={handleReview}
      />

      <WalletModal 
        isOpen={showWallet} 
        onClose={() => setShowWallet(false)}
      />

      {/* Delete confirmation modal */}
      <Modal isOpen={!!deletingTaskId} onClose={() => setDeletingTaskId(null)} title="Удалить задачу?" maxWidth="max-w-sm">
        <p className="text-sm text-slate-600 mb-5">Эта задача и все отклики будут удалены. Отменить действие нельзя.</p>
        <div className="flex gap-3">
          <button onClick={handleDeleteTask} className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white font-semibold text-sm hover:bg-rose-700 transition-colors">
            Удалить
          </button>
          <button onClick={() => setDeletingTaskId(null)} className="btn-secondary flex-1">
            Отмена
          </button>
        </div>
      </Modal>
    </div>
  );
}

// ─── Portfolio Form Component ─────────────────────────────────
function PortfolioForm({ 
  onSubmit, 
  submitLabel, 
  form, 
  setForm, 
  currentUser, 
  generating, 
  handleGenerateAI, 
  coverFile, 
  setCoverFile, 
  editingItem, 
  galleryFiles, 
  setGalleryFiles, 
  loading,
  onCancel
}) {
  return (
    <form onSubmit={onSubmit} className="bg-white rounded-[2rem] border border-slate-100 p-8 shadow-sm flex flex-col gap-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="form-group md:col-span-2 flex items-end gap-3">
          <div className="flex-1">
            <label className="form-label text-sm">Название проекта *</label>
            <input className="input-field text-base" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Например: Редизайн приложения банка" required />
          </div>
          {currentUser.isPremium && (
            <button 
              type="button" 
              onClick={handleGenerateAI}
              disabled={generating}
              className="px-6 py-4 bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-50"
            >
              {generating ? '...' : 'Авто-заполнение ✨'}
            </button>
          )}
        </div>
        <div className="form-group">
          <label className="form-label text-sm">Ваша роль</label>
          <input className="input-field text-base" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))} placeholder="Frontend разработчик, UI/UX дизайнер..." />
        </div>
        <div className="form-group">
          <label className="form-label text-sm">Ссылка на проект</label>
          <input className="input-field text-base" value={form.url} onChange={e => setForm(f => ({ ...f, url: e.target.value }))} placeholder="https://..." />
        </div>
        <div className="form-group md:col-span-2">
          <label className="form-label text-sm">Технологии (через запятую)</label>
          <input className="input-field text-base" value={form.technologies} onChange={e => setForm(f => ({ ...f, technologies: e.target.value }))} placeholder="React, Node.js, Figma, TailwindCSS..." />
        </div>
        <div className="form-group md:col-span-2">
          <label className="form-label text-sm">Описание проекта</label>
          <textarea className="input-field text-base h-24 resize-none" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Какую проблему решал проект? Какой был процесс работы?" />
        </div>
        <div className="form-group md:col-span-2">
          <label className="form-label text-sm">Ключевые достижения</label>
          <textarea className="input-field text-base h-24 resize-none" value={form.achievements} onChange={e => setForm(f => ({ ...f, achievements: e.target.value }))} placeholder="Например: Ускорил загрузку на 30%, нарисовал 50 экранов..." />
        </div>

        {/* Customer Review Section */}
        <div className="md:col-span-2 space-y-4 pt-4 border-t border-slate-50">
          <div className="flex items-center gap-2 mb-2">
             <span className="w-8 h-px bg-indigo-200" />
             <p className="text-[10px] font-black uppercase text-indigo-500 tracking-[0.2em]">Отзыв заказчика</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             <div className="md:col-span-2">
               <textarea 
                 className="input-field text-sm h-20 resize-none italic bg-slate-50/50" 
                 value={form.reviewText} 
                 onChange={e => setForm(f => ({ ...f, reviewText: e.target.value }))} 
                 placeholder="«Работой очень доволен, всё сделано в срок...»" 
               />
             </div>
             <div className="md:col-span-2">
               <input 
                 type="text" 
                 className="input-field text-xs font-bold" 
                 value={form.reviewAuthor} 
                 onChange={e => setForm(f => ({ ...f, reviewAuthor: e.target.value }))} 
                 placeholder="Имя заказчика и его роль (например: Иван С., CEO TechCorp)" 
               />
             </div>
          </div>
        </div>
        
        {/* Media Upload */}
        <div className="md:col-span-2 border-t border-slate-100 pt-6">
           <label className="form-label text-sm mb-4">Медиафайлы проекта</label>
           <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
              <div>
                 <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-2">Обложка</span>
                 <label htmlFor="cover-upload" className="cursor-pointer inline-block py-2 px-4 rounded-xl text-sm font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors">
                   Выберите файл
                 </label>
                 <input id="cover-upload" type="file" accept="image/*" onChange={e => setCoverFile(e.target.files[0])} className="hidden" />
                 {coverFile ? (
                   <div className="mt-2 flex items-center gap-2">
                      <span className="w-8 h-8 flex items-center justify-center bg-indigo-100 text-indigo-600 rounded-lg text-[10px] font-black underline truncate max-w-[100px]">{coverFile.name}</span>
                      <span className="text-[9px] text-indigo-600 font-bold uppercase tracking-widest">Новая</span>
                   </div>
                 ) : editingItem?.imageUrl ? (
                    <div className="mt-2 flex items-center gap-2">
                       <img src={editingItem.imageUrl} className="w-10 h-10 rounded-lg object-cover border-2 border-white shadow-sm" alt="Current" />
                       <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Текущая</span>
                    </div>
                 ) : (
                   <p className="text-xs text-slate-400 mt-2">Файл не выбран</p>
                 )}
              </div>
              <div>
                 <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-2">Галерея (до 5 фото)</span>
                 <label htmlFor="gallery-upload" className="cursor-pointer inline-block py-2 px-4 rounded-xl text-sm font-semibold bg-violet-50 text-violet-700 hover:bg-violet-100 transition-colors">
                   Выбрать файлы
                 </label>
                 <input id="gallery-upload" type="file" multiple accept="image/*" onChange={e => setGalleryFiles(Array.from(e.target.files).slice(0,5))} className="hidden" />
                 {galleryFiles.length > 0 ? (
                   <p className="text-xs text-indigo-600 mt-2 font-medium">{galleryFiles.length} новых фото</p>
                 ) : editingItem?.galleryUrls?.length > 0 ? (
                    <div className="mt-2 flex gap-1 items-center">
                       {editingItem.galleryUrls.map((u, i) => (
                          <img key={i} src={u} className="w-8 h-8 rounded-md object-cover border border-white" alt="" />
                       ))}
                       <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest ml-1">Текущие</span>
                    </div>
                 ) : (
                   <p className="text-xs text-slate-400 mt-2">0 фото выбрано</p>
                 )}
              </div>
           </div>
        </div>
      </div>
      <div className="flex gap-4 pt-4 border-t border-slate-100">
        <button type="submit" disabled={loading} className="btn-primary py-4 text-sm flex-1">{loading ? 'Публикация...' : submitLabel}</button>
        <button type="button" onClick={onCancel} className="btn-secondary py-4 text-sm flex-1">Отмена</button>
      </div>
    </form>
  );
}
