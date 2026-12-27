# Modelo do carro 3D

Gera `src/assets/carro.glb`. Nada daqui vai para o site; serve para alterar o carro.

- `carro.py`: forma da carroceria (gaiola de pontos) e ferramentas de corte
- `cortes.py`: vidros, portas, capô, faróis, lanternas e grade
- `pecas.py`: rodas, retrovisores, placas, motor e interior
- `exporta.py`, `toque.py`: gravam cada material e a malha simples que recebe o toque
- `junta.py`, `comprime.mjs`: montam e comprimem o arquivo final

Numa pasta de trabalho com cópia destes arquivos, Python com `bpy` (Blender 5) e
`npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer`:

```bash
python exporta.py && python toque.py && python junta.py && node comprime.mjs
```

Depois de trocar o modelo, refaça `public/carro-sujo.webp` e `public/carro-limpo.webp`,
que aparecem enquanto o 3D carrega ou quando o aparelho não tem WebGL.
