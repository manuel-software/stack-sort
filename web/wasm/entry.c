/*
** Entry point for the browser: JavaScript writes the numbers as argv strings
** into memory and calls run(argc, argv), which calls the program's own main().
*/
int	main(int argc, char *argv[]);

int	run(int argc, char **argv) { return (main(argc, argv)); }
