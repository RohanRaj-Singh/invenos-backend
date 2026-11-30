{{-- Shared A4 document styles for single and multi-document PDFs. --}}
<style>
    @page { margin: 22px 26px 28px; }
    * { box-sizing: border-box; }
    html, body { background: #ffffff; }
    body { font-family: DejaVu Sans, sans-serif; font-size: 11px; color: #111827; margin: 0; }
    .brand-bar { height: 5px; background: #0f766e; margin-bottom: 18px; }
    table { width: 100%; border-collapse: collapse; }
    .header td { vertical-align: top; }
    .biz-name { font-size: 19px; font-weight: bold; letter-spacing: -0.3px; }
    .muted { color: #6b7280; }
    .small { font-size: 9.5px; }
    .doc-title { text-align: right; font-size: 15px; font-weight: bold; letter-spacing: 1px; color: #0f766e; }
    .meta { text-align: right; font-size: 10px; margin-top: 4px; }
    .meta span { display: block; }
    .section { margin-top: 12px; }
    .label { font-size: 8.5px; text-transform: uppercase; letter-spacing: 0.6px; color: #6b7280; margin-bottom: 2px; }
    .party { font-size: 12px; font-weight: bold; }
    .items thead th { font-size: 8.5px; text-transform: uppercase; letter-spacing: 0.5px; color: #374151; border-bottom: 1.5px solid #111827; padding: 6px 4px; text-align: left; }
    .items tbody td { border-bottom: 1px solid #e5e7eb; padding: 6px 4px; vertical-align: top; }
    .items tbody tr:nth-child(even) td { background: #f9fafb; }
    .right { text-align: right; }
    .center { text-align: center; }
    .totals { width: 46%; margin-left: 54%; margin-top: 12px; border: 1px solid #e5e7eb; border-top: 3px solid #0f766e; padding: 8px 12px; }
    .totals td { padding: 3px 0; }
    .totals .grand td { border-top: 1px solid #d1d5db; font-size: 13px; font-weight: bold; padding-top: 6px; }
    .badge { display: inline-block; padding: 2px 7px; border-radius: 8px; font-size: 9px; font-weight: bold; }
    .paid { background: #d1fae5; color: #065f46; }
    .unpaid { background: #fee2e2; color: #991b1b; }
    .partial { background: #fef3c7; color: #92400e; }
    .terms { margin-top: 10px; font-size: 9.5px; color: #6b7280; }
    .signatures { margin-top: 20px; }
    .signatures td { width: 33%; text-align: center; padding-top: 26px; }
    .sig-line { border-top: 1px solid #9ca3af; margin: 0 12px; padding-top: 4px; font-size: 9px; color: #4b5563; }
    .footer { position: fixed; bottom: -14px; left: 0; right: 0; text-align: center; font-size: 8.5px; color: #9ca3af; }
    {{-- Multi-document separators. A new page per invoice keeps totals and
         signatures with their own line items instead of splitting them. --}}
    .doc-break { page-break-after: always; }
    .doc-break:last-child { page-break-after: auto; }
</style>
