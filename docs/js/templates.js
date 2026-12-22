/* Galeri template. */
'use strict';

  // =======================================================================
  // 7. TEMPLATES GALLERY (INCLUDING 12-COLUMN CAMPAIGN & MARCOM TICKET TRACKER)
  // =======================================================================
  function buildMarcomTicketTrackerTable(tableId) {
    return {
      id: tableId,
      name: 'Ticket Tracker 2026',
      hidden: false,
      fields: [
        { id: 'f_campaign', name: 'Campaign Name', type: 'text', width: 225 },
        {
          id: 'f_brand', name: 'Brand', type: 'select', width: 130, options: [
            { label: 'Willow', bg: 'bg-orange-500 text-white' },
            { label: 'Nova', bg: 'bg-pink-200 text-pink-900' },
            { label: 'BRAND EXPO', bg: 'bg-emerald-600 text-white' },
            { label: 'Acme', bg: 'bg-blue-600 text-white' },
            { label: 'Summit', bg: 'bg-amber-500 text-white' }
          ]
        },
        { id: 'f_brief', name: 'Brief', type: 'longtext', width: 210 },
        {
          id: 'f_marcom', name: 'Marcom', type: 'select', width: 120, options: [
            { label: 'Chris', bg: 'bg-blue-600 text-white' },
            { label: 'Megan', bg: 'bg-emerald-600 text-white' },
            { label: 'James', bg: 'bg-indigo-600 text-white' }
          ]
        },
        {
          id: 'f_status', name: 'Status', type: 'select', width: 130, options: [
            { label: 'FA', bg: 'bg-green-600 text-white' },
            { label: 'On Progress', bg: 'bg-orange-500 text-white' },
            { label: 'To Do', bg: 'bg-slate-200 text-slate-800' }
          ]
        },
        { id: 'f_ticket_no', name: 'Ticket Number', type: 'text', width: 150 },
        { id: 'f_turunan', name: 'Turunan', type: 'number', width: 95 },
        { id: 'f_ticket_accepted', name: 'Ticket Accepted', type: 'date', width: 145 },
        { id: 'f_date_col', name: 'Date', type: 'date', width: 135, showCalendarIcon: true },
        { id: 'f_ticket_fa', name: 'Ticket FA', type: 'date', width: 145 },
        { id: 'f_comment', name: 'Comment', type: 'longtext', width: 195 },
        {
          id: 'f_work_duration',
          name: 'Work Duration',
          type: 'formula',
          width: 145,
          formula: '{Ticket FA} - {Ticket Accepted}',
          hint: 'Selisih hari kerja Ticket FA dikurangi Ticket Accepted (Sabtu & Minggu tidak dihitung; kosong jika tanggal belum lengkap)'
        }
      ],
      records: [
        {
          id: 'rm1', _createdAt: '01/10/2026 09:00',
          f_campaign: 'Spring Poster Design - Willow',
          f_brand: 'Willow',
          f_brief: '01-October-2026 09:00\nPOSTER BRIEF WILLOW\n\nCreate a campaign poster for the Willow brand in-store display.',
          f_marcom: 'Chris',
          f_status: 'FA',
          f_ticket_no: '260900000295',
          f_turunan: 6,
          f_ticket_accepted: '2026-10-01',
          f_date_col: '2026-10-15',
          f_ticket_fa: '2026-10-26',
          f_comment: 'Approved and ready to print.',
          _comments: []
        },
        {
          id: 'rm2', _createdAt: '02/10/2026 10:15',
          f_campaign: 'POS Brand Expo Riverside Mall',
          f_brand: 'Nova',
          f_brief: 'POS materials and standing displays for the Nova booth at the Riverside Mall expo.',
          f_marcom: 'Megan',
          f_status: 'FA',
          f_ticket_no: '261000000003',
          f_turunan: 5,
          f_ticket_accepted: '2026-10-02',
          f_date_col: '2026-10-08',
          f_ticket_fa: '2026-10-10',
          f_comment: 'Delivered on time.',
          _comments: []
        },
        {
          id: 'rm3', _createdAt: '06/10/2026 09:20',
          f_campaign: 'Willow Dream&Co. Interactive TV Image',
          f_brand: 'Willow',
          f_brief: '06-October-2026 09:20\nINTERACTIVE TV DREAM&CO\n\nWaiting for the Ticket FA date so Work Duration displays automatically without negative numbers.',
          f_marcom: 'Megan',
          f_status: 'On Progress',
          f_ticket_no: '261000000006',
          f_turunan: 1,
          f_ticket_accepted: '2026-10-06',
          f_date_col: '2026-10-14',
          f_ticket_fa: '',
          f_comment: 'Not FA yet (Work Duration empty).',
          _comments: []
        },
        {
          id: 'rm4', _createdAt: '07/10/2026 11:05',
          f_campaign: 'POS Clearance Sale Denver',
          f_brand: 'BRAND EXPO',
          f_brief: 'Banner and promo materials for the Denver Clearance Sale.',
          f_marcom: 'Megan',
          f_status: 'FA',
          f_ticket_no: '261000000049',
          f_turunan: 6,
          f_ticket_accepted: '2026-10-07',
          f_date_col: '2026-10-14',
          f_ticket_fa: '2026-10-16',
          f_comment: 'FA approved.',
          _comments: []
        }
      ]
    };
  }

  function createBaseInstance(name, workspaceId, color, templateId = 'blank', icon = 'initials') {
    const newBaseId = 'base-' + Date.now();
    const firstTblId = 'tbl-' + Date.now();
    const indTable = (typeof buildIndustryTable === 'function') ? buildIndustryTable(templateId, firstTblId) : null;
    const firstTable = indTable ? indTable : templateId === 'tpl-marcom-tracker'
      ? buildMarcomTicketTrackerTable(firstTblId)
      : {
          id: firstTblId,
          name: 'Table 1',
          hidden: false,
          fields: [
            { id: 'f_title', name: 'Name', type: 'text', width: 220 },
            { id: 'f_status', name: 'Status', type: 'select', width: 135, options: [
              { label: 'To do', bg: 'bg-slate-200 text-slate-800' },
              { label: 'In progress', bg: 'bg-amber-200 text-amber-900' },
              { label: 'Done', bg: 'bg-emerald-200 text-emerald-900' }
            ]},
            { id: 'f_pic', name: 'Assignee', type: 'collaborator', width: 165 },
            { id: 'f_budget', name: 'Anggaran (Rp)', type: 'currency', width: 145 },
            { id: 'f_due', name: 'Due Date', type: 'date', width: 135 }
          ],
          records: [
            { id: 'r-' + Date.now(), _createdAt: nowTimestamp(), f_title: 'Inisiasi Proyek Baru', f_status: 'To do', f_pic: 'James Carter', f_budget: 2500000, f_due: '2026-12-15', _comments: [] }
          ]
        };

    const newBase = {
      id: newBaseId,
      workspaceId: workspaceId || state.workspaces[0].id,
      name: name || 'Untitled Base',
      color: resolveBaseHex(color),
      icon: icon || 'initials',
      starred: true,
      shared: true,
      googleDriveBackup: {
        enabled: false,
        email: '',
        sheetName: `[Firetable Backup] ${name || 'Untitled Base'}`,
        sheetId: '',
        lastSyncedAt: '',
        syncCount: 0,
        logs: []
      },
      tables: [firstTable]
    };
    state.bases.push(newBase);
    saveState();
    openBase(newBaseId);
    showToast(`Base "${newBase.name}" berhasil dibuat!`);
  }
