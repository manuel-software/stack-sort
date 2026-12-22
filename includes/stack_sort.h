#ifndef STACK_SORT_H
# define STACK_SORT_H

# include "libft.h"
# include "ft_stack.h"

// Operations
void	swap(t_stack *stack);
void	rotate(t_stack *stack);
void	reverse_rotate(t_stack *stack);
void	sa(t_stack *a, t_stack *b);
void	sb(t_stack *a, t_stack *b);
void	pa(t_stack *a, t_stack *b);
void	pb(t_stack *a, t_stack *b);
void	ra(t_stack *a, t_stack *b);
void	rra(t_stack *a, t_stack *b);

// Sort
void	sort_small(t_stack *a, t_stack *b);
void	sort_medium(t_stack *a, t_stack *b);
void	sort_large(t_stack *a, t_stack *b);

#endif
