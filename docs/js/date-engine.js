/* Parser tanggal dan mesin hari kerja. */
'use strict';

  // =======================================================================
  // 3. DATE PARSER & WORKING DAYS ENGINE (WORK DURATION WITHOUT WEEKENDS)
  // =======================================================================
  function parseFlexibleDate(val) {
    if (!val) return null;
    if (val instanceof Date && !isNaN(val.getTime())) {
      return new Date(val.getFullYear(), val.getMonth(), val.getDate());
    }
    const s = String(val).trim();
    if (!s || s.toLowerCase() === 'dd/mm/yyyy' || s === '-') return null;

    // Format ISO: YYYY-MM-DD
    const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
    if (isoMatch) {
      const dt = new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
      return isNaN(dt.getTime()) ? null : dt;
    }

    // Format DD/MM/YYYY atau DD-MM-YYYY
    const dmyMatch = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/.exec(s);
    if (dmyMatch) {
      const dt = new Date(Number(dmyMatch[3]), Number(dmyMatch[2]) - 1, Number(dmyMatch[1]));
      return isNaN(dt.getTime()) ? null : dt;
    }

    const fallback = new Date(s);
    if (isNaN(fallback.getTime())) return null;
    return new Date(fallback.getFullYear(), fallback.getMonth(), fallback.getDate());
  }

  function calculateWorkingDays(startVal, endVal) {
    const startDate = parseFlexibleDate(startVal);
    const endDate = parseFlexibleDate(endVal);
    // Kosong jika Ticket Accepted atau Ticket FA belum diisi
    if (!startDate || !endDate) return '';
    // Cegah angka negatif (seperti -33072) jika Ticket FA lebih awal dari Ticket Accepted
    if (endDate < startDate) return '';

    let count = 0;
    const cur = new Date(startDate.getTime());
    while (cur < endDate) {
      cur.setDate(cur.getDate() + 1);
      const day = cur.getDay(); // 0 = Minggu, 6 = Sabtu
      if (day !== 0 && day !== 6) {
        count++;
      }
    }
    return count;
  }

  function evaluateFormula(formulaStr, rec, table, targetField = null) {
    if (!table || !rec) return '';
    try {
      const rawFormula = String(formulaStr || '').trim();
      const isWorkDurationField = targetField && (
        targetField.id === 'f_work_duration' ||
        targetField.id === 'f_duration' ||
        /work\s*duration/i.test(String(targetField.name || ''))
      );
      const networkdaysMatch = /NETWORKDAYS\(\s*\{([^}]+)\}\s*,\s*\{([^}]+)\}\s*\)/i.exec(rawFormula);
      const workdaysFnMatch = /^WORKDAYS\(\s*\{([^}]+)\}\s*,\s*\{([^}]+)\}\s*\)$/i.exec(rawFormula);
      const dateDiffMatch = /^\{\s*([^}]+)\s*\}\s*-\s*\{\s*([^}]+)\s*\}$/.exec(rawFormula);

      if (networkdaysMatch || workdaysFnMatch || dateDiffMatch || isWorkDurationField) {
        let startColName = 'ticket accepted';
        let endColName = 'ticket fa';

        if (networkdaysMatch) {
          startColName = networkdaysMatch[1].trim().toLowerCase();
          endColName = networkdaysMatch[2].trim().toLowerCase();
        } else if (workdaysFnMatch) {
          endColName = workdaysFnMatch[1].trim().toLowerCase();
          startColName = workdaysFnMatch[2].trim().toLowerCase();
        } else if (dateDiffMatch) {
          endColName = dateDiffMatch[1].trim().toLowerCase();
          startColName = dateDiffMatch[2].trim().toLowerCase();
        }

        const endField = table.fields.find(f => f.name.trim().toLowerCase() === endColName)
          || table.fields.find(f => f.id === 'f_ticket_fa' || f.id === 'f_fa_date');
        const startField = table.fields.find(f => f.name.trim().toLowerCase() === startColName)
          || table.fields.find(f => f.id === 'f_ticket_accepted' || f.id === 'f_accepted');

        if (endField && startField) {
          const fv = f => (f.type === 'created_time' ? String(rec._createdAt || '').split(' ')[0]
            : f.type === 'modified_time' ? String(rec._modifiedAt || rec._createdAt || '').split(' ')[0] : rec[f.id]);
          const days = calculateWorkingDays(fv(startField), fv(endField));
          return days === '' ? '' : `${days} hari`;
        }
        return '';
      }

      if (!rawFormula) return '';
      let expr = rawFormula;
      table.fields.forEach(f => {
        const token = `{${f.name}}`;
        if (expr.includes(token)) {
          const rawVal = Number(rec[f.id]);
          const num = Number.isFinite(rawVal) ? rawVal : 0;
          expr = expr.split(token).join(String(num));
        }
      });
      if (!/^[0-9+\-*/().\s]+$/.test(expr)) return '';
      const result = Function(`"use strict"; return (${expr});`)();
      if (!Number.isFinite(result)) return '';
      if (targetField && targetField.formulaFormat === 'percent') return (Math.round(result * 10) / 10).toLocaleString('id-ID') + '%';
      if (targetField && targetField.formulaFormat === 'number') return (Math.round(result * 100) / 100).toLocaleString('id-ID');
      return formatRupiah(result);
    } catch {
      return '';
    }
  }
