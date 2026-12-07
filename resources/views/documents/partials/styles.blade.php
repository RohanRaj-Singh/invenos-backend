{{-- Shared document styles for the PDF pipeline.
     `documents/partials/styles` serves the sheet-paper documents (invoice,
     purchase bill). `thermal` styles the roll-paper receipt, whose width is
     the paper width and whose height is whatever the content needs.
--}}
@if(($document['layout'] ?? 'classic') === 'thermal')
<style>
    * { box-sizing: border-box; }
    html, body { background: #ffffff; margin: 0; }
    body { font-family: Helvetica, Arial, sans-serif; font-size: 9px; line-height: 1.3; color: #111827; }
    .t-receipt { padding: 3mm; }
    .t-head { text-align: center; }
    .t-logo { max-height: 28px; max-width: 70%; object-fit: contain; margin-bottom: 3px; }
    .t-biz { font-size: 12px; font-weight: bold; letter-spacing: -0.2px; }
    .t-muted { color: #4b5563; font-size: 8px; }
    .t-center { text-align: center; }
    .t-rule { border-top: 1px dashed #9ca3af; margin: 5px 0; }
    .t-rule.t-strong { border-top: 1px solid #111827; }
    .t-meta { margin-top: 3px; }
    .t-row { display: table; width: 100%; padding: 1px 0; }
    .t-row span:first-child { display: table-cell; }
    .t-row span:last-child { display: table-cell; text-align: right; }
    .t-strong { font-weight: bold; }
    .t-items { }
    .t-item { padding: 2px 0; }
    .t-item-name { font-weight: bold; word-wrap: break-word; }
    .t-item-barcode { font-size: 7px; color: #4b5563; word-break: break-all; }
    .t-item-line { display: table; width: 100%; }
    .t-item-line span:first-child { display: table-cell; color: #374151; }
    .t-item-line span:last-child { display: table-cell; text-align: right; white-space: nowrap; }
    .t-totals { }
    .t-totals .t-row { padding: 1.5px 0; }
    .t-grand { font-size: 11.5px; font-weight: bold; padding-top: 3px; }
    .t-grand span { font-weight: bold; }
    .t-notes { margin-top: 3px; word-wrap: break-word; }
</style>
@else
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
@endif
