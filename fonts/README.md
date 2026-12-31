# Las letras de LegajoHYS

Acá están los archivos originales, como los entrega Google Fonts. La aplicación no los pide a ningún otro sitio.

| Letra | Para qué | Licencia |
|---|---|---|
| [Outfit](https://github.com/Outfitio/Outfit-Fonts) | Títulos | [OFL 1.1](outfit/OFL.txt) |
| [Inter](https://github.com/rsms/inter), en su versión «18pt» | Todo lo demás | [OFL 1.1](inter/OFL.txt) |

## Las versiones livianas

El navegador descarga las de `app/estilos/letras/`: las mismas letras, con los caracteres del español y de los demás idiomas europeos. Si falta alguno, se ve con la letra del aparato.

Se hacen una sola vez, con [fonttools](https://github.com/fonttools/fonttools) 4.69.1 y brotli 1.2.1 (`pip install fonttools==4.69.1 brotli==1.2.1`). No hacen falta para instalar ni para programar LegajoHYS. Desde la carpeta principal, en una terminal de Linux o de Mac:

```sh
U='U+0020-007E,U+00A0-017F,U+0218-021B,U+1E80-1E85,U+1E9E,U+1EF2-1EF3,U+2010-2015,U+2018-201E,U+2020-2022,U+2026,U+2030,U+2032-2033,U+2039-203A,U+2044,U+20AC,U+2116,U+2122,U+2190-2193,U+2212,U+2248,U+2260,U+2264-2265'
liviana() { pyftsubset "fonts/$1" --unicodes="$U" --layout-features+=tnum --flavor=woff2 --output-file="app/estilos/letras/$2.woff2"; }

liviana inter/Inter_18pt-Regular.ttf inter-400
liviana inter/Inter_18pt-Medium.ttf inter-500
liviana inter/Inter_18pt-SemiBold.ttf inter-600
liviana outfit/Outfit-SemiBold.ttf outfit-600
liviana outfit/Outfit-Bold.ttf outfit-700
```
