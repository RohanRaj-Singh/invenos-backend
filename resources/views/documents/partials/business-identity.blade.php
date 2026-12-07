{{-- Business identity block: logo, name, address and contact details.

     Used by every sheet-paper document body. The logo follows the resolved
     profile branding (width in mm, left/center/right) and reads the image from
     the absolute storage path emitted by the PDF pipeline — the web URL cannot
     be loaded by DomPDF, which runs with remote access disabled.

     Keys:
       $b          branding (business_logo_path, business_name, address, …)
       $v          visibility map
       $branding   profile branding config (logo_width_mm, logo_align)
       $compact    smaller type for narrow papers (optional, default false)
--}}
@php($logoWidth = (float) ($branding['logo_width_mm'] ?? 34))
@php($logoAlign = $branding['logo_align'] ?? 'left')
@php($maxHeight = ($compact ?? false) ? 16 : 26)
@php($logoStyle = 'width: '.($logoWidth > 0 ? $logoWidth : 34).'mm; max-height: '.$maxHeight.'mm; object-fit: contain;'.($logoAlign === 'center' ? ' display: block; margin: 0 auto 4pt;' : ($logoAlign === 'right' ? ' display: block; margin: 0 0 4pt auto;' : ' margin-bottom: 4pt;')))

@if(!empty($b['business_logo']) && ($v['show_business_logo'] ?? true))
    @if(!empty($b['business_logo_path']))
        <img src="{{ $b['business_logo_path'] }}" alt="" style="{{ $logoStyle }}">
    @endif
@endif
@if($v['show_business_name'] ?? true)
    <div class="biz-name">{{ $b['business_name'] ?? 'Invenos' }}</div>
@endif
@if(!empty($b['address']) && ($v['show_business_address'] ?? true))<div class="muted small">{{ $b['address'] }}</div>@endif
@if(!empty($b['phone']) && ($v['show_business_phone'] ?? true))<div class="muted small">{{ $b['phone'] }}</div>@endif
@if(!empty($b['email']) && ($v['show_business_email'] ?? true))<div class="muted small">{{ $b['email'] }}</div>@endif
@if(!empty($b['website']) && ($v['show_business_website'] ?? true))<div class="muted small">{{ $b['website'] }}</div>@endif
@if(!empty($b['tax_number']) && ($v['show_tax_number'] ?? false))<div class="muted small">NTN: {{ $b['tax_number'] }}</div>@endif
