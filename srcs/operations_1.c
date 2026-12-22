#include "stack_sort.h"

void	sa(t_stack *a, t_stack *b)
{
	(void)b;
	if (a->size > 1)
	{
		ft_putendl("sa");
		swap(a);
	}
}

void	sb(t_stack *a, t_stack *b)
{
	(void)a;
	if (b->size > 1)
	{
		ft_putendl("sb");
		swap(b);
	}
}

void	ra(t_stack *a, t_stack *b)
{
	(void)b;
	if (a->size > 1)
	{
		ft_putendl("ra");
		rotate(a);
	}
}

void	rra(t_stack *a, t_stack *b)
{
	(void)b;
	if (a->size > 1)
	{
		ft_putendl("rra");
		reverse_rotate(a);
	}
}
