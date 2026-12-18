# **************************************************************************** #
#                                                                              #
#                                                         :::      ::::::::    #
#    Makefile                                           :+:      :+:    :+:    #
#                                                     +:+ +:+         +:+      #
#    By: msousa <msousa@student.42.fr>              +#+  +:+       +#+         #
#                                                 +#+#+#+#+#+   +#+            #
#    Created: 2021/10/29 15:00:20 by msousa            #+#    #+#              #
#    Updated: 2022/02/09 20:57:56 by msousa           ###   ########.fr        #
#                                                                              #
# **************************************************************************** #

CFLAGS	= -Wall -Wextra -Werror -g
LINKS		= -Llibft -lft
CC			= gcc
RM			= rm -f
INC			= -Iincludes -Ilibft/include
UNAME 	:= ${shell uname}
OBJ			= ${SRC:.c=.o}
SRC			= push_swap.c srcs/stack.c srcs/operations_0.c srcs/operations_1.c \
					srcs/sort.c

NAME		= push_swap

${NAME}:	${OBJ}
					${MAKE} -C libft
					${CC} ${CFLAGS} ${OBJ} ${LINKS} -o $@

%.o:%.c
					${CC} ${CFLAGS} ${INC} -c $< -o $@

all:			${NAME}

style:
					-norminette $$( find . -type f \( -name "*.c" -or -name "*.h" \) )

test:		## checker and argument tests on an AddressSanitizer + UBSan build
					${MAKE} -C libft
					${CC} -Wall -Wextra -Werror -g -fsanitize=address,undefined -fno-sanitize-recover=undefined \
						${INC} ${SRC} ${LINKS} -o tests/push_swap_asan
					python3 tests/check.py tests/push_swap_asan
					tests/args.sh tests/push_swap_asan

web:		## browser visualiser: the C compiled to WebAssembly (needs clang)
					cd web && npm ci && npm run build

docs:		web  ## docs site in site/ (visualiser at /demo/)
					cd website && npm ci && npm run build
					rm -rf site && cp -r website/out site

docs-serve:	web  ## live-reload docs at http://localhost:3000
					cd website && npm ci && npm run dev

e2e:		docs  ## Playwright on the built site (SITE_URL=... for the live one)
					cd web && npx playwright test

libft-sync:	## vendor libft release V (make libft-sync V=2.1.0); never edit libft/ by hand
					sh libft/sync.sh ${V}

help:		## list targets
					@grep -E '^[a-z0-9-]+:.*##' Makefile | sed 's/:.*##/\t/' | expand -t 14

clean:
					${MAKE} clean -C libft
					${RM} ${OBJ}

fclean:		clean
					${RM} ${NAME} tests/push_swap_asan

re: 			fclean all

.PHONY : 	all clean fclean re bonus style test web docs docs-serve e2e help libft-sync
