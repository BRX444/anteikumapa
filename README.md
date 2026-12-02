# ANTEIKU · Xtreino de Brawl Stars

Site para **sortear modos e mapas** de um xtreino (treino/scrim) de Brawl Stars, com visual inspirado em Tokyo Ghoul: preto, branco e vermelho, vinhas e lírios-aranha animados no fundo, sorriso assustador e sangue escorrendo na hora do sorteio.

Funciona só com HTML, CSS e JavaScript puro: não precisa instalar nada nem fazer build.

## O que o site faz

- **Escolha de até 3 modos.** Ao marcar um quarto modo, o primeiro que você escolheu é desmarcado.
- **Sorteio de 3 mapas** (três lacunas em arco). Antes do resultado aparece um sorriso assustador e o sangue escorre pela tela.
- **Baixar imagem** do resultado: gera um PNG 1600×900 com as vinhas e flores do site, pronto para mandar no grupo.
- **Opções do sorteio:** não repetir mapas já sorteados, preferir um mapa de cada modo e ligar/desligar o som (os sons são gerados no próprio navegador).
- **Cardápio:** liga/desliga modos e mapas, e adiciona ou remove mapas.
- **Registro:** histórico dos sorteios, do mais recente para o mais antigo.
- Tudo é salvo no navegador (`localStorage`), então a lista e o histórico continuam lá quando você volta.

## Como abrir

**Jeito mais simples:** baixe o projeto e abra o arquivo `index.html` no navegador.

**Com um servidor local** (útil para testar no celular, na mesma rede Wi-Fi):

```bash
python -m http.server 8000
```

Depois abra `http://localhost:8000` no computador. No celular, use o IP do computador no lugar de `localhost`.

## Publicar no GitHub Pages

1. Envie os arquivos para um repositório no GitHub.
2. No repositório, vá em **Settings → Pages**.
3. Em **Build and deployment**, escolha **Deploy from a branch**, selecione a branch `main` e a pasta `/ (root)`, e salve.
4. Em alguns minutos o site fica em `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`.

Todos os caminhos dos arquivos são relativos, então o site funciona dentro dessa subpasta sem ajustes.

## Estrutura

```
index.html        página e textos
css/style.css     visual (cores, animações, cursor, lacunas)
js/app.js         lógica: sorteio, cardápio, registro, fundo animado, imagem do resultado
js/data.js        modos e mapas iniciais (nomes em português do jogo)
js/icons.js       ícones dos modos embutidos, só para gerar a imagem do resultado
img/              ícones dos modos
```

## Personalizar

- **Pelo site:** use a seção **O Cardápio** para ligar, desligar, adicionar e remover mapas. Fica salvo só no seu navegador.
- **No código:** edite `js/data.js` para mudar os modos e mapas iniciais. Quem já tinha uma lista salva continua vendo a própria lista; para ver a nova, limpe os dados do site no navegador.
- Os mapas do jogo mudam de rotação a cada temporada, então vale revisar a lista de vez em quando.
- Se trocar um ícone em `img/`, gere de novo o `js/icons.js` com a mesma imagem (ele guarda uma cópia embutida usada ao baixar a imagem do resultado).

## Fontes

As fontes (Oswald, Shippori Mincho e Zen Kaku Gothic New) vêm do Google Fonts. Sem internet o site continua funcionando, só com fontes comuns no lugar.

## Aviso

Este é um projeto de fã, sem fins lucrativos. Este conteúdo não é afiliado, endossado, patrocinado nem aprovado especificamente pela Supercell, e a Supercell não é responsável por ele. Para mais informações, veja a [Política de Conteúdo de Fãs da Supercell](https://supercell.com/en/fan-content-policy/).

Brawl Stars, os nomes dos modos e mapas e as imagens dos ícones pertencem à Supercell. Tokyo Ghoul é obra de Sui Ishida, e este projeto não tem vínculo com a obra.
