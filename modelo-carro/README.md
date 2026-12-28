# Modelos 3D da visita

Geram `src/assets/visita/` e os quadros de `public/visita/`. Nada daqui vai para o site; serve para alterar o carro, a loja ou as cenas. Tudo foi modelado para este projeto, sem modelo de terceiros.

## Carro

- `carro.py`, `cortes.py`, `pecas.py`: carroceria, vidros, portas, faróis, rodas, placas e interior
- `exporta.py`, `toque.py`, `junta.py`, `comprime.mjs`: gravam e juntam as malhas do carro

## Visita (`visita/`)

- `loja.py`, `cena.py`: a loja, a partir das fotos da fachada e do interior, e as funções comuns
- `q1.py` a `q10.py`, `q.html`, `salva.py`: os dez quadros aprovados
- `ex_loja2.py`: loja, piso e a luz gravada em textura
- `ex_rua.py`, `ex_pecas.py`, `ex_gotas.py`, `motor.py`: rua, ferramentas, espuma, gotas e motor
- `junta_v.py`, `pack_v.mjs`: montam e comprimem os arquivos finais

São os roteiros de trabalho como foram usados: Python com `bpy` (Blender 5), numa pasta `carro/` com todos eles juntos, ao lado de `v/` (saídas) e `glt/` (`junta_v.py`, `pack_v.mjs` e `npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer`).

## De onde vem cada imagem

| Arquivo | Origem |
| --- | --- |
| `src/assets/visita/luz-*.webp` | luz da loja calculada no Blender |
| `src/assets/visita/rua.webp` | rua modelada no Blender; não é foto do endereço |
| `src/assets/visita/placa.webp` | placa da fachada, recortada das fotos da loja |
| `public/visita/NN.webp` | quadros do Blender; o `01` é captura da cena do site |
| `public/visita/NN-empe.webp` | capturas da cena do site em pé, para celular |
| `public/compartilhar.jpg` | quadro 3 com o nome da loja |
| `public/fotos/` | fotos reais de clientes, vindas do projeto no Lovable |

Se a cena mudar, refaça os quadros: eles aparecem enquanto o 3D carrega e no lugar dele.
