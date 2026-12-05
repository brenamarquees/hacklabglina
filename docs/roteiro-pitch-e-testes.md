# Roteiro do pitch (3 min) — grave a TELA da demo, não precisa aparecer

| Tempo | O que mostrar | O que falar |
|---|---|---|
| 0:00–0:25 | Tela inicial da demo, com a Lina | "Investir fora do país exige identidade, comprovante, residência fiscal e origem do dinheiro. Metade das pessoas desiste no meio do cadastro. E cortar etapas não resolve, porque aumenta fraude. Nosso desafio: cadastro em até 5 minutos, sem baixar a qualidade da verificação." |
| 0:25–0:35 | Clicar em "Entrar como investidor" | "A regra do nosso produto: cada dado pedido tem um motivo, e a pessoa entende esse motivo. O avaliador entra com um clique, sem cadastro e com dados fictícios." |
| 0:35–1:20 | TESTE-002: etapa 1 (mostrar a frase de motivo embaixo do CPF), progresso e tempo restante, digitar um CPF errado para ver o erro no campo, enviar o comprovante → "Não conseguimos ler o endereço" → reenviar | "Progresso e tempo restante sempre visíveis. O erro diz o que corrigir e preserva o resto. Aqui o comprovante chegou cortado: a pessoa vê o que aconteceu, o que fazer, e reenvia só esse arquivo." |
| 1:20–1:45 | Conferir leitura (confiança %), declarações com o resumo e a pergunta de checagem, revisar com "Alterar" | "Ela confere o que foi lido, entende o que está assinando, com essa pergunta de checagem, e revisa sem refazer nada." |
| 1:45–2:00 | Tela "Enviado": automático × decisão humana e tempo ativo | "No final, ela sabe o que a máquina conferiu e o que vai para uma pessoa. O tempo ativo fica abaixo de 5 minutos." `[citar o tempo medido nos testes]` |
| 2:00–2:40 | Sair → "Entrar como analista" → caso → parecer → cofre (v1 e v2 do comprovante) → "Pergunte ao cofre: qual o endereço do cliente?" → Pedir novo comprovante / Aprovar | "O analista recebe o parecer separado em automático e humano, com evidência e confiança. Tem um cofre com versões e histórico, e uma busca em linguagem natural que responde com a fonte. A automação confere e organiza. Quem decide é sempre uma pessoa." |
| 2:40–3:00 | Mostrar rapidamente a troca de idioma e o 403 / README | "O controle de acesso fica no servidor: um investidor não vê o caso de outro. Testamos com `[N]` pessoas sem conhecimento financeiro. Nossa missão: menos abandono, sem abrir mão do controle." |

**Dicas da live:** use pouco tempo no problema e a maior parte na solução, termine com a missão e não tampe a tela com rosto ou avatar. Suba no YouTube como **Não listado** e teste o link numa aba anônima.

---

# Roteiro de teste com voluntários (5 min cada, por WhatsApp ou ao lado)

1. Mande o link da demo. Diga só: "Clique em *Entrar como investidor*, escolha o perfil TESTE-002 e tente terminar o cadastro. Use só os dados que já vêm preenchidos." **Não ajude.**
2. Cronometre do clique em "Começar" até "Cadastro enviado". A própria tela final mostra o **tempo ativo**: peça um print.
3. Ao final, pergunte:
   - "O que acontece agora com o seu cadastro?" (Esperado: uma pessoa vai analisar.)
   - "Por que pediram o comprovante de endereço?"
   - "Em algum momento você travou ou ficou com dúvida? Onde?"
4. Anote na tabela do README (seção 5): código P01/P02/P03, perfil (ex.: "52 anos, nunca investiu"), tempo, se concluiu, se entendeu e a dificuldade observada.
5. Se algo foi mudado por causa do teste (até um texto), registre em "O que mudamos". Se nada foi mudado, escreva "nenhuma alteração; ponto anotado para próxima versão".

> Não peça nem registre nome, documentos ou dados financeiros dos voluntários.
