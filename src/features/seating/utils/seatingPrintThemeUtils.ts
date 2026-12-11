export const getAisleTheme = (aisleName: string, subTitle: string, isMonochrome?: boolean) => {
  if (isMonochrome) {
    return {
      border: 'border-2 border-slate-900',
      bg: 'bg-white',
      headerBg: 'bg-slate-100 text-slate-950 border-2 border-slate-900 font-black',
      accentText: 'text-slate-900 font-black',
      svgFill: '#f1f5f9',
      svgStroke: '#0f172a',
      svgTextColor: '#020617',
      svgSubTextColor: '#0f172a',
    };
  }

  const text = `${aisleName} ${subTitle}`.toLowerCase();
  if (text.includes('1') || text.includes('hành lang')) {
    return {
      border: 'border-2 border-blue-400',
      bg: 'bg-blue-50/20',
      headerBg: 'bg-blue-100/90 text-blue-950 border-blue-400',
      accentText: 'text-blue-700',
      svgFill: '#dbeafe',
      svgStroke: '#60a5fa',
      svgTextColor: '#172554',
      svgSubTextColor: '#1d4ed8',
    };
  }
  if (text.includes('2') || text.includes('giữa phải')) {
    return {
      border: 'border-2 border-emerald-400',
      bg: 'bg-emerald-50/20',
      headerBg: 'bg-emerald-100/90 text-emerald-950 border-emerald-400',
      accentText: 'text-emerald-700',
      svgFill: '#d1fae5',
      svgStroke: '#34d399',
      svgTextColor: '#064e3b',
      svgSubTextColor: '#047857',
    };
  }
  if (text.includes('3') || text.includes('giữa trái')) {
    return {
      border: 'border-2 border-amber-400',
      bg: 'bg-amber-50/20',
      headerBg: 'bg-amber-100/90 text-amber-950 border-amber-400',
      accentText: 'text-amber-800',
      svgFill: '#fef3c7',
      svgStroke: '#fbbf24',
      svgTextColor: '#451a03',
      svgSubTextColor: '#92400e',
    };
  }
  if (text.includes('4') || text.includes('cửa sổ')) {
    return {
      border: 'border-2 border-rose-400',
      bg: 'bg-rose-50/20',
      headerBg: 'bg-rose-100/90 text-rose-950 border-rose-400',
      accentText: 'text-rose-700',
      svgFill: '#ffe4e6',
      svgStroke: '#fb7185',
      svgTextColor: '#4c0519',
      svgSubTextColor: '#be123c',
    };
  }
  return {
    border: 'border-2 border-slate-400',
    bg: 'bg-slate-50/40',
    headerBg: 'bg-slate-200/80 text-slate-900 border-slate-400',
    accentText: 'text-slate-600',
    svgFill: '#e2e8f0',
    svgStroke: '#94a3b8',
    svgTextColor: '#0f172a',
    svgSubTextColor: '#475569',
  };
};
