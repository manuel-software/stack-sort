#!/usr/bin/env bash
# Argument handling: expected exit code, stdout and stderr for each input.
set -u
BIN=$(realpath "${1:-./stack-sort}")
fail=0
check() { # check "<args>" <code> "<stdout>" "<stderr>"
	out=$("$BIN" $1 2>/tmp/ps_err); code=$?; err=$(cat /tmp/ps_err)
	if [ "$code" = "$2" ] && [ "$out" = "$3" ] && [ "$err" = "$4" ]; then
		echo "  ok    [$1]"
	else
		echo "  FAIL  [$1]: exit $code, stdout [$out], stderr [$err]"; fail=1
	fi
}
check "" 0 "" ""
check "5 99999999999999999999" 1 "" "Error"
check "5 18446744073709551617" 1 "" "Error"
check "5 2147483648" 1 "" "Error"
check "5 -2147483649" 1 "" "Error"
check "1 1" 1 "" "Error"
check "1 x" 1 "" "Error"
check "2 00000000000000000001" 0 "ra" ""
check "3 -2147483648 2147483647" 0 "sa" ""
check "1 2 3" 0 "" ""
exit $fail
