# This Source Code Form is subject to the terms of the Mozilla Public
# License, v. 2.0. If a copy of the MPL was not distributed with this
# file, You can obtain one at http://mozilla.org/MPL/2.0/.
"""Poe os icones das bandeiras dentro do liz.exe ja compilado (so Windows).

O build local so reempacota o Liz (nao recompila o liz.exe), entao os icones novos do catalogo
(recursos 1120 em diante, scripts/apply.py) entram aqui pela API do Windows (UpdateResource).
Num build completo eles ja vem do splash.rc e este script nao muda nada.
Uso: python scripts/local/icones-exe.py <caminho do liz.exe>
"""
import ctypes
import os
import struct
import sys
from ctypes import wintypes

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import liz_flags_pane  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RT_ICON, RT_GROUP_ICON = 3, 14
k32 = ctypes.WinDLL("kernel32", use_last_error=True)
k32.BeginUpdateResourceW.restype = wintypes.HANDLE
k32.BeginUpdateResourceW.argtypes = [wintypes.LPCWSTR, wintypes.BOOL]
k32.UpdateResourceW.argtypes = [wintypes.HANDLE, ctypes.c_void_p, ctypes.c_void_p, wintypes.WORD, ctypes.c_void_p, wintypes.DWORD]
k32.EndUpdateResourceW.argtypes = [wintypes.HANDLE, wintypes.BOOL]


def read_ico(path):
    data = open(path, "rb").read()
    _, _, n = struct.unpack_from("<HHH", data, 0)
    out = []
    for i in range(n):
        w, h, cc, res, planes, bits, size, off = struct.unpack_from("<BBBBHHII", data, 6 + i * 16)
        out.append(((w, h, cc, res, planes, bits), data[off:off + size]))
    return out


def main(exe):
    h = k32.BeginUpdateResourceW(exe, False)
    if not h:
        raise OSError(ctypes.get_last_error(), "BeginUpdateResource")
    icon_id = 21000
    for i, key in enumerate(liz_flags_pane.flags()):
        res = 1120 + i
        imgs = read_ico(os.path.join(ROOT, "icons", "liz-flag-" + key + ".ico"))
        group = struct.pack("<HHH", 0, 1, len(imgs))
        for (w, hh, cc, r, planes, bits), blob in imgs:
            buf = ctypes.create_string_buffer(blob, len(blob))
            if not k32.UpdateResourceW(h, RT_ICON, icon_id, 0, buf, len(blob)):
                raise OSError(ctypes.get_last_error(), "UpdateResource icon")
            group += struct.pack("<BBBBHHIH", w, hh, cc, r, planes, bits, len(blob), icon_id)
            icon_id += 1
        gb = ctypes.create_string_buffer(group, len(group))
        if not k32.UpdateResourceW(h, RT_GROUP_ICON, res, 0, gb, len(group)):
            raise OSError(ctypes.get_last_error(), "UpdateResource group")
    if not k32.EndUpdateResourceW(h, False):
        raise OSError(ctypes.get_last_error(), "EndUpdateResource")
    print(f"icones das bandeiras no {exe} (recursos 1120-{1120 + len(liz_flags_pane.flags()) - 1})")


if __name__ == "__main__":
    main(sys.argv[1])
