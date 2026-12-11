<?php
/** Iconos SVG en línea (trazo 1.8, heredan currentColor). */
function icono(string $n, int $s = 20): string
{
    $p = [
        'dashboard' => '<rect x="3" y="3" width="7" height="8" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="15" width="7" height="6" rx="2"/>',
        'registro'  => '<path d="M9 3h6a1 1 0 0 1 1 1v1H8V4a1 1 0 0 1 1-1z"/><path d="M8 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><path d="M8 12h8M8 16h5"/>',
        'fuga'      => '<path d="M4 7h9a3 3 0 0 1 3 3v1"/><path d="M4 4v6"/><path d="M16 14c0 0-2.5 3-2.5 4.5a2.5 2.5 0 0 0 5 0C18.5 17 16 14 16 14z"/>',
        'gota'      => '<path d="M12 3s-6 6.6-6 11a6 6 0 0 0 12 0c0-4.4-6-11-6-11z"/>',
        'campana'   => '<path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
        'buscar'    => '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',
        'salir'     => '<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4"/><path d="M15 16l4-4-4-4M19 12H9"/>',
        'grafica'   => '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
        'llave'     => '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
        'toma'      => '<path d="M3 10h8v4H3z"/><path d="M11 11h5a3 3 0 0 1 3 3v2"/><path d="M7 10V6M5 6h4"/><path d="M19 19.5a1.2 1.2 0 1 1-2.4 0c0-.9 1.2-2.3 1.2-2.3s1.2 1.4 1.2 2.3z"/>',
        'camara'    => '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
        'check'     => '<path d="m5 12 5 5 9-10"/>',
        'pin'       => '<path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>',
        'reloj'     => '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
        'alumno'    => '<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
        'menu'      => '<path d="M4 7h16M4 12h16M4 17h16"/>',
        'alerta'    => '<path d="M12 4 2.8 19h18.4z"/><path d="M12 10v4M12 17v.5"/>',
        'foco'      => '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
        'usuarios'  => '<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.2A5 5 0 0 1 21 19"/>',
        'candado'   => '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
        'docente'   => '<path d="M3 5h12v9H3z"/><path d="M7 18h4M9 14v4"/><circle cx="19" cy="8" r="2"/><path d="M16 21v-3a3 3 0 0 1 6 0v3"/>',
        'tanque'    => '<rect x="5" y="4" width="14" height="17" rx="3"/><path d="M5 13c2 1 4-1 7 0s5 1 7 0"/>',
        'peso'      => '<path d="M12 3v18M16 7.5c0-1.7-1.8-3-4-3s-4 1.3-4 3 1.8 2.6 4 3 4 1.3 4 3-1.8 3-4 3-4-1.3-4-3"/>',
    ];
    return '<svg class="ico" width="' . $s . '" height="' . $s . '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' . ($p[$n] ?? '') . '</svg>';
}
