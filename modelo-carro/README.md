# Modelos 3D da visita

Geram `src/assets/visita/` e os quadros de `public/visita/`. Nada daqui vai para o site; serve para alterar o carro, a loja ou as cenas. Tudo foi modelado para este projeto, sem modelo de terceiros.

## Base

- `carro.py`, `cortes.py`, `pecas.py`: carroceria, vidros, portas, faróis e placas; `toque.py`: volume simples para o arrasto
- `visita/loja.py`, `visita/cena.py`: a casca da loja, a partir das fotos da fachada e do interior
- `visita/ex_loja2.py`: piso, letreiro e a gravação da luz; `visita/motor.py`, `visita/ex_gotas.py`: motor e gotas

## Acabamento (`realismo/`)

- `kit.py`: torno, tubo, caixa de quina redonda, superfície em grade. Tudo leva cor, aspereza e matéria (couro, plástico, pneu, metal) em cada vértice
- `cabine.py`, `fora.py`, `real_carro.py`: interior, rodas, grade, faróis e a junção do carro em poucas malhas
  - Os bancos são costurados na malha: gomos, canal da costura, franzido ao lado dela, vincos de uso e o vivo que fecha o couro no tecido. O grão do couro é textura, feita em `materiais.ts`
- `ao.py`, `real_ao.py`, `motor_ao.py`: sombra de contato calculada uma vez e guardada no vértice, para não custar nada no celular
- `ferram.py`, `espuma.py`: politriz, lança, extratora, pano e a manta de espuma
- `loja3.py`: armário, painel de panos, lavadora, baldes, mangueira e a luz da loja; `luz.py` tira o ruído e grava as texturas
- `rua2.py`: a rua do outro lado do portão
- `junta_r.py`, `pack_r.mjs`: montam e comprimem `carro.bin`, `pecas.bin` e `loja.bin` (GLB em gzip, aberto por `carro.ts`)

Ordem: `real_carro` → `real_ao` → `ferram`, `espuma`, `motor_ao` → `loja3` → `luz`, `junta_r`, `pack_r`. Só `loja3` demora: uns 10 minutos em quatro núcleos.

São os roteiros de trabalho como foram usados: Python com `bpy` (Blender 5), numa pasta `carro/` com todos eles juntos, ao lado de `v/` (saídas) e `glt/` (`junta_r.py`, `pack_r.mjs` e `npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer`).

## De onde vem cada imagem

| Arquivo                        | Origem                                                |
| ------------------------------ | ----------------------------------------------------- |
| `src/assets/visita/luz-*.webp` | luz da loja calculada no Blender                      |
| `src/assets/visita/rua.webp`   | rua modelada no Blender; não é foto do endereço       |
| `src/assets/visita/placa.webp` | placa da fachada, recortada das fotos da loja         |
| `public/visita/NN.webp`        | capturas da cena do site                              |
| `public/visita/NN-empe.webp`   | as mesmas capturas em pé, para celular                |
| `public/compartilhar.jpg`      | captura da lavagem com o nome da loja                 |
| `public/fotos/`                | fotos reais de clientes, vindas do projeto no Lovable |

Se a cena mudar, refaça os quadros: eles aparecem enquanto o 3D carrega e no lugar dele. Cada serviço tem dois, antes (`NN.webp`) e depois (`NN-depois.webp`), com a mesma câmera e sem a ferramenta. A câmera anda com velocidade limitada: entre uma captura e outra, passe por uma parada a três ou mais de distância, que aí ela salta; `realismo/quadros.cjs` captura os pares numa página de teste que expõe a cena.
