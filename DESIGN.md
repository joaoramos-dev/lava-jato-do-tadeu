---
name: Lava Jato do Tadeu
description: A visita à loja, do banco do motorista até a entrega.
colors:
  preto-parede: "oklch(0.145 0.003 286)"
  branco-led: "oklch(1 0 0)"
  vermelho-faixa: "oklch(0.567 0.227 27.6)"
  vermelho-fundo: "oklch(0.497 0.2 27.6)"
  vermelho-aceso: "oklch(0.67 0.215 27)"
  placa-clara: "oklch(0.96 0.002 286)"
  cinza-apoio: "oklch(0.79 0.007 70)"
  verde-aberto: "oklch(0.76 0.18 150)"
typography:
  display:
    fontFamily: "Bevan, Rockwell Extra Bold, Rockwell, serif"
    fontSize: "clamp(2.75rem, min(12.4vw, 13svh), 6.5rem)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "Bevan, Rockwell Extra Bold, Rockwell, serif"
    fontSize: "clamp(2.125rem, min(9.4vw, 9.5svh), 4.75rem)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Bevan, Rockwell Extra Bold, Rockwell, serif"
    fontSize: "clamp(1.25rem, min(5.6vw, 3.5svh), 2.125rem)"
    fontWeight: 400
    lineHeight: 1.12
  body:
    fontFamily: "Archivo, Arial Nova, Arial, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 500
    lineHeight: 1.45
  label:
    fontFamily: "Archivo, Arial Nova, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
rounded:
  none: "0rem"
components:
  botao:
    backgroundColor: "{colors.vermelho-faixa}"
    textColor: "{colors.branco-led}"
    rounded: "{rounded.none}"
    padding: "0.75rem 1.75rem 0.75rem 1.5rem"
    height: "3.25rem"
  botao-hover:
    backgroundColor: "{colors.vermelho-fundo}"
  botao-claro:
    backgroundColor: "{colors.branco-led}"
    textColor: "{colors.preto-parede}"
  dia:
    backgroundColor: "{colors.placa-clara}"
    textColor: "{colors.preto-parede}"
    height: "3.25rem"
  dia-escolhido:
    backgroundColor: "{colors.vermelho-faixa}"
    textColor: "{colors.branco-led}"
---

# Design System: Lava Jato do Tadeu

## Overview

**Creative North Star: "A visita"**

O site é a loja. A cena ocupa a tela inteira e o texto fica embaixo, sobre o chão escuro. Quem rola anda pela loja e faz a ferramenta trabalhar; com mouse, também dá para arrastar.

As cores, a letra e o corte dos botões vêm da loja de verdade: parede preta, faixa vermelha em ângulo, LED branco em zigue-zague, letra gorda inclinada da placa.

**Key Characteristics:**

- Cena em tela cheia, interface mínima
- Uma linha entre antes e depois em todo serviço
- Vermelho só para agir e para o que está escolhido
- Canto cortado, nunca arredondado

## Colors

Preto da parede, branco do LED e um vermelho só.

### Primary

- **Vermelho da faixa** (oklch(0.567 0.227 27.6)): botões, opção escolhida, marca do trecho atual e rodapé.
- **Vermelho aceso** (oklch(0.67 0.215 27)): texto vermelho sobre preto, no passar do mouse.

### Neutral

- **Preto da parede** (oklch(0.145 0.003 286)): fundo da página.
- **Placa clara** (oklch(0.96 0.002 286)): dias e tipo de veículo ainda não escolhidos.
- **Cinza de apoio** (oklch(0.79 0.007 70)): atalhos parados e autoria das avaliações.
- **Verde aberto** (oklch(0.76 0.18 150)): só o ponto de loja aberta.

**The Cor do Serviço Rule.** Qualquer outra cor vem da cena: branco da espuma, roxo do descontaminante, amarelo do pano, cor do carro escolhida pela pessoa. A interface não as repete.

## Typography

**Display Font:** Bevan inclinada (reserva Rockwell). **Body Font:** Archivo (reserva Arial).

### Hierarchy

- **Display** (400, até 6.5rem, 1): nome da parada. Palavra comprida diminui até caber no celular.
- **Headline** (400, até 4.75rem, 1): perguntas da recepção e da entrega.
- **Title** (400, até 2.125rem, 1.12): serviços na recepção.
- **Body** (500, 1.125rem; 1.25rem a partir de 48rem, até 34em): uma frase por parada.
- **Label** (600, 1rem): atalhos.

**The Placa Rule.** Bevan é a voz da placa: nomes, perguntas e dias. Frases e botões são Archivo.

## Layout

Cada parada tem um palco preso de 100svh dentro de um trecho mais alto; a altura do trecho é a duração da cena. Texto embaixo à esquerda, ação embaixo à direita; abaixo de 48rem, um sobre o outro. Margem lateral única: clamp(1rem, 3vw, 3.5rem). O topo tem 3.5rem e a pista de atalhos, 4rem mais a área segura do aparelho.

## Elevation & Depth

Sem sombras na interface. A profundidade é da cena. Uma cortina escura parada sobre a cena garante a leitura do texto embaixo e no topo.

**The Matéria Rule.** Na cena, cada coisa responde à luz como a coisa de verdade: couro com poro, vinco, vivo e costura dupla, pneu com sulco, barro com volume, espuma que cobre a lataria e escorre para o chão, piso que molha na lavagem. Nada de cor chapada nem de objeto solto sem função na loja.

**The Conta Fechada Rule.** O que não se mexe é calculado antes (luz da loja, sombra de contato, matéria no vértice). Por quadro ficam só os efeitos que a luz viva pede, todos em `imagem.ts`: sombra do carro e das ferramentas, reflexo no piso, brilho em volta das lâmpadas e luz na névoa. Cada um some onde não aparece, custa menos no celular e sai sozinho, reflexo primeiro, névoa depois, quando o aparelho não acompanha. Efeito novo entra nessa fila.

**The Luz Acesa Rule.** Só brilha o que é lâmpada, farol, tela ou reflexo delas. A névoa pertence à lavagem, ao vapor e à entrega; nunca lava o preto do pneu num close nem entra na cabine. O piso reflete como borracha molhada: borrado, esticado e fraco visto de cima, para não competir com o texto.

## Shapes

Raio zero. Botões têm o canto inferior direito cortado em 1rem; "Pedir horário" na pista tem a borda esquerda inclinada; serviço escolhido termina em ângulo. As amostras de cor do carro são o único círculo.

## Components

### Buttons

Vermelho cheio, texto branco 700, 3.25rem de altura, canto cortado. Passar o mouse escurece. O foco fica por dentro (-6px), porque o corte esconderia um contorno por fora.

### Navigation

Pista presa embaixo com os sete serviços e "Pedir horário". O trecho atual ganha uma linha vermelha de 4px em cima; serviço no pedido ganha um visto. No celular a pista desliza e acompanha o trecho.

### Inputs

Dias e veículo são botões de opção de verdade, placa clara que fica vermelha quando escolhida.

### A linha (assinatura)

Em todo serviço, a cena divide antes e depois e a ferramenta anda sobre a divisão, com a rolagem. No toque é só a rolagem, sem arraste nem dica, num trecho mais longo; a ferramenta tem ritmo próprio e um gesto forte não a apressa. Sem 3D, a mesma linha passa do quadro de antes para o de depois, também para quem reduz movimento; com mouse, a ferramenta também se arrasta. No teclado, uma régua aparece ao receber foco.

## Do's and Don'ts

### Do:

- **Do** mostrar o serviço acontecendo antes de descrevê-lo.
- **Do** manter "Pedir horário" ao alcance em toda parada.
- **Do** entregar os quadros parados, na mesma ordem, a quem reduz movimento ou não tem 3D.
- **Do** refazer os quadros parados quando a cena mudar.

### Don't:

- **Don't** apresentar a cena 3D como carro atendido. Carro atendido é foto.
- **Don't** arredondar cantos nem pôr sombra na interface.
- **Don't** abrir uma segunda cena 3D na página.
- **Don't** animar entrada de texto fora do corte em ângulo que já existe.
